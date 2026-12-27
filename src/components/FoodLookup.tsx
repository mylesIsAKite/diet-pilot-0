import { Camera, Keyboard, Loader2, Plus, ScanBarcode, Search, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  fetchOffBarcode,
  fetchOffSearch,
  mergeFoodResults,
  normalizeBarcode,
  searchLocalFoods,
  type FoodLookupItem,
} from "../lib/foodLookup";

function fmtG(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

function MacroLine({ item }: { item: FoodLookupItem }) {
  return (
    <span className="food-result-meta">
      {item.servingLabel} · {item.calories} kcal · P {fmtG(item.proteinG)}g · C {fmtG(item.carbsG)}g · F{" "}
      {fmtG(item.fatG)}g
    </span>
  );
}

interface FoodResultRowProps {
  item: FoodLookupItem;
  onFill: (item: FoodLookupItem) => void;
  onLog: (item: FoodLookupItem) => void;
}

export function FoodResultRow({ item, onFill, onLog }: FoodResultRowProps) {
  return (
    <li className="food-result">
      <button type="button" className="food-result-main" onClick={() => onFill(item)} title="Fill in the form">
        <span className="food-result-name">{item.name}</span>
        <MacroLine item={item} />
        <span className={`food-source-tag ${item.source === "local" ? "is-local" : "is-off"}`}>
          {item.source === "local" ? "Common food" : "Open Food Facts"}
        </span>
      </button>
      <button
        type="button"
        className="food-result-log"
        onClick={() => onLog(item)}
        aria-label={`Log ${item.name}, ${item.calories} calories`}
      >
        <Plus size={16} /> Log
      </button>
    </li>
  );
}

interface FoodSearchBoxProps {
  onFill: (item: FoodLookupItem) => void;
  onLog: (item: FoodLookupItem) => void;
  onOpenScanner: () => void;
}

/** Type-to-search food lookup: instant local results + Open Food Facts results. */
export function FoodSearchBox({ onFill, onLog, onOpenScanner }: FoodSearchBoxProps) {
  const [query, setQuery] = useState("");
  const [local, setLocal] = useState<FoodLookupItem[]>([]);
  const [online, setOnline] = useState<FoodLookupItem[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "offline">("idle");

  useEffect(() => {
    const q = query.trim();
    setLocal(searchLocalFoods(q, 6));
    setOnline([]);
    if (q.length < 2) {
      setStatus("idle");
      return;
    }
    const controller = new AbortController();
    setStatus("loading");
    const timer = window.setTimeout(() => {
      fetchOffSearch(q, controller.signal, 6)
        .then((items) => {
          setOnline(items);
          setStatus("done");
        })
        .catch(() => {
          if (!controller.signal.aborted) setStatus("offline");
        });
    }, 450);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query]);

  const results = mergeFoodResults(local, online, 10);
  const showResults = query.trim().length > 0;

  return (
    <div className="food-search">
      <div className="food-search-row">
        <label className="food-search-input-wrap">
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            className="food-search-input"
            placeholder="Search a food, e.g. Greek yogurt, banana…"
            aria-label="Search for a food"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoComplete="off"
          />
          {query && (
            <button type="button" className="food-search-clear" onClick={() => setQuery("")} aria-label="Clear search">
              <X size={16} />
            </button>
          )}
        </label>
        <button type="button" className="btn btn-mint food-scan-btn" onClick={onOpenScanner}>
          <ScanBarcode size={18} /> Scan Barcode
        </button>
      </div>

      {showResults && (
        <div className="food-results" aria-live="polite">
          {results.length > 0 ? (
            <ul className="food-result-list">
              {results.map((item) => (
                <FoodResultRow
                  key={item.id}
                  item={item}
                  onFill={(i) => {
                    onFill(i);
                    setQuery("");
                  }}
                  onLog={(i) => {
                    onLog(i);
                    setQuery("");
                  }}
                />
              ))}
            </ul>
          ) : (
            status !== "loading" && (
              <p className="food-search-hint">
                No matches yet. Try a simpler word, or type it into the form below.
              </p>
            )
          )}
          <p className="food-search-status">
            {status === "loading" && (
              <>
                <Loader2 size={13} className="spin" /> Looking up more foods…
              </>
            )}
            {status === "offline" && "Showing built-in foods. Online food lookup is unavailable right now."}
            {status === "done" && results.length > 0 && "Tap a food to fill the form, or tap Log to add it right away."}
          </p>
        </div>
      )}
    </div>
  );
}

interface BarcodeScannerModalProps {
  open: boolean;
  onClose: () => void;
  onFill: (item: FoodLookupItem) => void;
  onLog: (item: FoodLookupItem) => void;
}

type CameraState = "starting" | "scanning" | "denied" | "unavailable";

interface DetectedBarcode {
  rawValue: string;
}
interface BarcodeDetectorLike {
  detect(source: HTMLVideoElement): Promise<DetectedBarcode[]>;
}
type BarcodeDetectorCtor = new (opts?: { formats?: string[] }) => BarcodeDetectorLike;

const BARCODE_FORMATS = ["ean_13", "ean_8", "upc_a", "upc_e"];

export function BarcodeScannerModal({ open, onClose, onFill, onLog }: BarcodeScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [camera, setCamera] = useState<CameraState>("starting");
  const [manual, setManual] = useState("");
  const [manualMessage, setManualMessage] = useState<string | null>(null);
  const [looking, setLooking] = useState(false);
  const [found, setFound] = useState<FoodLookupItem | null>(null);
  const [scannedCode, setScannedCode] = useState<string | null>(null);

  const lookup = async (code: string) => {
    setLooking(true);
    setFound(null);
    setScannedCode(code);
    setManualMessage(null);
    try {
      const result = await fetchOffBarcode(code);
      if (result.ok) {
        setFound(result.item);
      } else if (result.reason === "invalid") {
        setManualMessage("That doesn't look like a barcode. Enter the 8, 12, or 13 digits under the bars.");
      } else if (result.reason === "no_nutrition") {
        setManualMessage("We found that product, but it has no calorie info yet. You can type it in the form instead.");
      } else {
        setManualMessage("We couldn't find that barcode. Try again, or type the food in the form.");
      }
    } catch {
      setManualMessage("Barcode lookup is unavailable right now. Please try again in a moment.");
    } finally {
      setLooking(false);
    }
  };

  // Start the camera when the modal opens; stop it on close.
  useEffect(() => {
    if (!open) return;
    let stopped = false;
    let stream: MediaStream | null = null;
    let raf = 0;
    let zxingStop: (() => void) | null = null;
    setCamera("starting");

    const onDetected = (raw: string) => {
      if (stopped) return;
      const code = normalizeBarcode(raw);
      if (!code) return;
      stopped = true;
      void lookup(code);
    };

    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCamera("unavailable");
        return;
      }
      const video = videoRef.current;
      if (!video) return;
      const Detector = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
      try {
        if (Detector) {
          stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } } });
          if (stopped) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          video.srcObject = stream;
          await video.play().catch(() => undefined);
          const detector = new Detector({ formats: BARCODE_FORMATS });
          setCamera("scanning");
          const tick = async () => {
            if (stopped) return;
            try {
              const codes = await detector.detect(video);
              if (codes[0]?.rawValue) onDetected(codes[0].rawValue);
            } catch {
              /* keep scanning */
            }
            raf = window.setTimeout(tick, 250) as unknown as number;
          };
          void tick();
        } else {
          const { BrowserMultiFormatOneDReader } = await import("@zxing/browser");
          const reader = new BrowserMultiFormatOneDReader();
          const controls = await reader.decodeFromConstraints(
            { video: { facingMode: { ideal: "environment" } } },
            video,
            (result) => {
              if (result) onDetected(result.getText());
            }
          );
          zxingStop = () => controls.stop();
          if (stopped) controls.stop();
          else setCamera("scanning");
        }
      } catch (err) {
        const name = (err as { name?: string })?.name ?? "";
        setCamera(name === "NotAllowedError" || name === "SecurityError" ? "denied" : "unavailable");
      }
    })();

    return () => {
      stopped = true;
      window.clearTimeout(raf);
      zxingStop?.();
      stream?.getTracks().forEach((t) => t.stop());
      const v = videoRef.current;
      if (v && v.srcObject) {
        (v.srcObject as MediaStream).getTracks().forEach((t) => t.stop());
        v.srcObject = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const submitManual = (e: FormEvent) => {
    e.preventDefault();
    const code = normalizeBarcode(manual);
    if (!code) {
      setManualMessage("Enter the 8, 12, or 13 digits printed under the barcode.");
      return;
    }
    void lookup(code);
  };

  const cameraMessage =
    camera === "denied"
      ? "Camera access is off. No problem! Type the barcode number below instead."
      : camera === "unavailable"
        ? "No camera is available on this device. Type the barcode number below instead."
        : camera === "starting"
          ? "Starting your camera…"
          : "Point your camera at the barcode on the package.";

  return (
    <div className="scanner-backdrop" role="presentation" onClick={onClose}>
      <div
        className="scanner-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Scan a barcode"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="scanner-head">
          <div className="scanner-title">
            <ScanBarcode size={22} /> Scan Barcode
          </div>
          <button type="button" className="scanner-close" onClick={onClose} aria-label="Close barcode scanner">
            <X size={18} />
          </button>
        </div>

        <div className={`scanner-camera ${camera === "denied" || camera === "unavailable" ? "is-off" : ""}`}>
          <video ref={videoRef} className="scanner-video" playsInline muted autoPlay />
          {(camera === "denied" || camera === "unavailable") && (
            <div className="scanner-camera-off">
              <Camera size={30} />
            </div>
          )}
          {camera === "scanning" && <div className="scanner-line" aria-hidden="true" />}
        </div>
        <p className="scanner-camera-msg">{cameraMessage}</p>

        {scannedCode && (
          <p className="scanner-code">
            Barcode: <strong>{scannedCode}</strong>
          </p>
        )}

        <form className="scanner-manual" onSubmit={submitManual}>
          <label className="scanner-manual-label" htmlFor="barcode-manual">
            <Keyboard size={15} /> Or type the barcode number
          </label>
          <div className="scanner-manual-row">
            <input
              id="barcode-manual"
              className="input"
              inputMode="numeric"
              placeholder="e.g. 012345678905"
              value={manual}
              onChange={(e) => setManual(e.target.value)}
            />
            <button type="submit" className="btn btn-primary btn-sm" disabled={looking}>
              {looking ? "Looking…" : "Look Up"}
            </button>
          </div>
        </form>

        {manualMessage && (
          <p className="calorie-note" role="status">
            {manualMessage}
          </p>
        )}

        {found && (
          <div className="scanner-found" role="status">
            <div className="food-result-name">{found.name}</div>
            <MacroLine item={found} />
            <div className="scanner-found-actions">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  onLog(found);
                  onClose();
                }}
              >
                <Plus size={15} /> Log It
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  onFill(found);
                  onClose();
                }}
              >
                Fill the Form
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
