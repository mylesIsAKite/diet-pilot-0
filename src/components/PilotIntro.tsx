import { useCallback, useEffect, useRef, useState } from "react";
import {
  getLaunchIntroDurationMs,
  isLaunchSkipKey,
  LAUNCH_SKIP_FADE_MS,
} from "../lib/launchIntro";
import { PilotMascot } from "./PilotMascot";

interface PilotIntroProps {
  onComplete: () => void;
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function Sparkle({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true">
      <path
        d="M16 1 C17.5 10 22 14.5 31 16 C22 17.5 17.5 22 16 31 C14.5 22 10 17.5 1 16 C10 14.5 14.5 10 16 1 Z"
        fill="currentColor"
      />
    </svg>
  );
}

/**
 * PilotIntro — a snappy ~2.3s cartoon intro starring Pilot the avocado.
 * Plays on fresh page load, can be skipped by the Skip button, tapping anywhere,
 * or pressing Escape / Enter / Space, and respects prefers-reduced-motion.
 */
export function PilotIntro({ onComplete }: PilotIntroProps) {
  const [reducedMotion] = useState(prefersReducedMotion);
  const [skipping, setSkipping] = useState(false);
  const finishedRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onComplete();
  }, [onComplete]);

  const skip = useCallback(() => {
    if (finishedRef.current || skipping) return;
    setSkipping(true);
    timersRef.current.push(window.setTimeout(finish, LAUNCH_SKIP_FADE_MS));
  }, [finish, skipping]);

  // Auto-complete after the full timeline (or the brief reduced-motion fade).
  useEffect(() => {
    const id = window.setTimeout(finish, getLaunchIntroDurationMs(reducedMotion));
    timersRef.current.push(id);
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
      timersRef.current = [];
    };
  }, [finish, reducedMotion]);

  // Keyboard skip.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isLaunchSkipKey(event.key)) return;
      event.preventDefault();
      skip();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [skip]);

  // Lock background scroll while the intro is on screen.
  useEffect(() => {
    const previousBody = document.body.style.overflow;
    const previousRoot = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousBody;
      document.documentElement.style.overflow = previousRoot;
    };
  }, []);

  const className = [
    "pilot-intro",
    reducedMotion ? "pilot-intro-reduced" : "",
    skipping ? "pilot-intro-skipping" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={className} role="presentation" onPointerDown={skip} data-testid="pilot-intro">
      <div className="pilot-intro-blobs" aria-hidden="true">
        <span className="pilot-intro-blob pilot-intro-blob-coral" />
        <span className="pilot-intro-blob pilot-intro-blob-mint" />
        <span className="pilot-intro-blob pilot-intro-blob-yellow" />
      </div>

      <div className="pilot-intro-stage">
        <div className="pilot-intro-flight" aria-hidden="true">
          {/* Dotted mint flight trail */}
          <svg className="pilot-intro-trail" viewBox="0 0 420 220" fill="none">
            <path
              d="M6 196 C 90 190, 120 120, 190 118 C 260 116, 280 60, 330 40"
              stroke="#4ECDC4"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray="1 18"
            />
          </svg>

          {/* Cloud puffs */}
          <span className="pilot-intro-cloud pilot-intro-cloud-1" />
          <span className="pilot-intro-cloud pilot-intro-cloud-2" />
          <span className="pilot-intro-cloud pilot-intro-cloud-3" />

          {/* Sparkles */}
          <Sparkle className="pilot-intro-sparkle pilot-intro-sparkle-1" />
          <Sparkle className="pilot-intro-sparkle pilot-intro-sparkle-2" />
          <Sparkle className="pilot-intro-sparkle pilot-intro-sparkle-3" />
          <Sparkle className="pilot-intro-sparkle pilot-intro-sparkle-4" />

          <div className="pilot-intro-mascot-wrap">
            <PilotMascot size={230} className="pilot-intro-mascot" mood="cheer" title="Pilot the avocado flying in" />
            <span className="pilot-intro-shadow" />
          </div>
        </div>

        <div className="pilot-intro-copy">
          <div className="pilot-intro-title">
            Diet Pilot <span className="pilot-intro-zero">0</span>
          </div>
          <div className="pilot-intro-tagline">Your friendly fuel co-pilot</div>
          <div className="pilot-intro-progress" aria-hidden="true">
            <span className="pilot-intro-progress-fill" />
          </div>
        </div>
      </div>

      <button
        type="button"
        className="pilot-intro-skip"
        onClick={(e) => {
          e.stopPropagation();
          skip();
        }}
      >
        Skip
      </button>
    </div>
  );
}

export { PilotIntro as LaunchIntro };
