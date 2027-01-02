import { useCallback, useEffect, useRef, useState } from "react";
import {
  getLaunchIntroDurationMs,
  isLaunchSkipKey,
  LAUNCH_SKIP_FADE_MS,
} from "../lib/launchIntro";

interface LaunchIntroProps {
  onComplete: () => void;
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function LaunchIntro({ onComplete }: LaunchIntroProps) {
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
    if (finishedRef.current) return;
    setSkipping(true);
    timersRef.current.push(window.setTimeout(finish, LAUNCH_SKIP_FADE_MS));
  }, [finish]);

  // Auto-complete after the full timeline (or the brief reduced-motion fade).
  useEffect(() => {
    const id = window.setTimeout(finish, getLaunchIntroDurationMs(reducedMotion));
    timersRef.current.push(id);
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
      timersRef.current = [];
    };
  }, [finish, reducedMotion]);

  // Keyboard skip: Escape / Enter / Space.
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
    "launch-intro",
    reducedMotion ? "launch-reduced" : "",
    skipping ? "launch-skipping" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className={className}
      role="presentation"
      onPointerDown={skip}
    >
      <div className="launch-grid" />

      <div className="launch-stage">
        <svg
          className="launch-mark"
          viewBox="0 0 240 240"
          width="240"
          height="240"
          fill="none"
        >
          <defs>
            <linearGradient id="launch-slash-trail" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0%" stopColor="#C9CDD3" stopOpacity="0" />
              <stop offset="100%" stopColor="#F4F5F7" stopOpacity="0.6" />
            </linearGradient>
            {/* Subtle silver metallic sheen for the Ø */}
            <linearGradient id="launch-silver" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#8E939B" />
              <stop offset="28%" stopColor="#F7F8F9" />
              <stop offset="50%" stopColor="#B9BDC4" />
              <stop offset="72%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#9BA0A8" />
            </linearGradient>
            <clipPath id="launch-slash-clip">
              <rect x="0" y="0" width="240" height="240" />
            </clipPath>
          </defs>

          {/* Corner reticle ticks */}
          <g className="launch-reticle" stroke="#B9BDC4" strokeWidth="1">
            <path d="M28 44 V28 H44" />
            <path d="M196 28 H212 V44" />
            <path d="M212 196 V212 H196" />
            <path d="M44 212 H28 V196" />
          </g>

          {/* Shockwave rings */}
          <circle className="launch-shock launch-shock-1" cx="120" cy="120" r="58" stroke="#C9CDD3" strokeWidth="1" />
          <circle className="launch-shock launch-shock-2" cx="120" cy="120" r="58" stroke="#C9CDD3" strokeWidth="1" />

          {/* The 0 — geometric tall oval */}
          <ellipse
            className="launch-zero"
            cx="120"
            cy="120"
            rx="46"
            ry="64"
            stroke="url(#launch-silver)"
            strokeWidth="7"
            pathLength={1}
          />

          {/* The slash of Ø + trailing streak, travelling along the diagonal */}
          <g clipPath="url(#launch-slash-clip)">
            <g className="launch-slash-track">
              <line
                className="launch-slash-trail"
                x1="62"
                y1="196"
                x2="178"
                y2="44"
                stroke="url(#launch-slash-trail)"
                strokeWidth="2"
              />
              <line
                className="launch-slash"
                x1="70"
                y1="186"
                x2="170"
                y2="54"
                stroke="url(#launch-silver)"
                strokeWidth="7"
                strokeLinecap="butt"
              />
            </g>
          </g>
        </svg>

        <div className="launch-wordmark-wrap">
          <img
            src="./logo-wordmark-light.png"
            alt=""
            className="launch-wordmark"
          />
          <div className="launch-status">
            <span className="launch-status-line" />
            <span>Precision nutrition &amp; training</span>
            <span className="launch-status-line" />
          </div>
        </div>
      </div>

      <div className="launch-flash" />

      <button
        type="button"
        className="launch-skip-btn"
        onPointerDown={(e) => e.stopPropagation()}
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
