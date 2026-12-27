import { useCallback, useEffect, useRef, useState } from "react";
import {
  getLaunchIntroDurationMs,
  isLaunchSkipKey,
  LAUNCH_SKIP_FADE_MS,
} from "../lib/launchIntro";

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
 * PilotIntro — a ~2.7s cannon gag.
 * A chunky cannon fires Pilot's glossy pit in an arc into the empty avocado,
 * the avocado thumps back, then springs up with a big smile.
 * Skippable via Skip, tapping anywhere, or Escape / Enter / Space.
 * Respects prefers-reduced-motion.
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

  useEffect(() => {
    const id = window.setTimeout(finish, getLaunchIntroDurationMs(reducedMotion));
    timersRef.current.push(id);
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
      timersRef.current = [];
    };
  }, [finish, reducedMotion]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isLaunchSkipKey(event.key)) return;
      event.preventDefault();
      skip();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [skip]);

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
        <svg
          className="pilot-cannon-scene"
          viewBox="0 0 760 430"
          role="img"
          aria-label="A cannon shoots Pilot's pit into the avocado, and Pilot jumps up smiling"
        >
          <ellipse className="pilot-cannon-ground" cx="380" cy="392" rx="330" ry="14" fill="#1A2A4A" opacity="0.06" />

          {/* Cannon */}
          <g className="pilot-cannon" aria-hidden="true">
            <g className="pilot-cannon-body">
              {/* carriage */}
              <path
                d="M46 292 L168 268 L196 318 L62 338 Z"
                fill="#FF6B6B"
                stroke="#1A2A4A"
                strokeWidth="7"
                strokeLinejoin="round"
              />
              <path d="M78 300 L150 286" stroke="#FFD0D0" strokeWidth="6" strokeLinecap="round" />
              {/* barrel */}
              <g transform="rotate(-16 120 250)">
                <rect x="42" y="214" width="168" height="72" rx="28" fill="#1A2A4A" />
                <rect x="58" y="226" width="120" height="16" rx="8" fill="#31456E" />
                <rect x="118" y="210" width="22" height="80" rx="8" fill="#FF6B6B" stroke="#1A2A4A" strokeWidth="5" />
                <rect x="188" y="204" width="36" height="92" rx="16" fill="#FFD93D" stroke="#1A2A4A" strokeWidth="6" />
                <ellipse cx="214" cy="250" rx="12" ry="32" fill="#0E1A33" />
              </g>
              {/* wheels */}
              <circle cx="78" cy="338" r="34" fill="#FFD93D" stroke="#1A2A4A" strokeWidth="7" />
              <circle cx="78" cy="338" r="12" fill="#FFF8F0" stroke="#1A2A4A" strokeWidth="5" />
              <circle cx="168" cy="332" r="28" fill="#FFD93D" stroke="#1A2A4A" strokeWidth="7" />
              <circle cx="168" cy="332" r="10" fill="#FFF8F0" stroke="#1A2A4A" strokeWidth="5" />
            </g>

            {/* POW starburst */}
            <g className="pilot-cannon-pow">
              <path
                d="M268 78 L286 112 L324 104 L304 136 L338 156 L300 166 L308 204 L276 182 L250 212 L246 174 L208 180 L230 148 L198 124 L236 120 Z"
                fill="#FFD93D"
                stroke="#1A2A4A"
                strokeWidth="5"
                strokeLinejoin="round"
              />
              <text
                x="270"
                y="158"
                textAnchor="middle"
                fontFamily="Fredoka, Nunito, sans-serif"
                fontWeight="700"
                fontSize="28"
                fill="#1A2A4A"
              >
                POW!
              </text>
            </g>

            {/* smoke puffs, drawn above the burst so they stay visible */}
            <g className="pilot-cannon-smoke">
              <circle cx="196" cy="150" r="24" fill="#FFFFFF" stroke="#D9CBBE" strokeWidth="4" />
              <circle cx="168" cy="128" r="17" fill="#FFFFFF" stroke="#D9CBBE" strokeWidth="4" />
              <circle cx="214" cy="122" r="14" fill="#F7FBFA" stroke="#D9CBBE" strokeWidth="3.5" />
              <circle cx="150" cy="156" r="12" fill="#FFFFFF" stroke="#D9CBBE" strokeWidth="3.5" />
            </g>
          </g>

          {/* dotted flight arc */}
          <path
            className="pilot-cannon-trail"
            d="M228 176 C 320 28, 470 36, 556 268"
            fill="none"
            stroke="#4ECDC4"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray="2 16"
          />

          {/* flying pit */}
          <g className="pilot-cannon-pit" aria-hidden="true">
            <ellipse cx="0" cy="0" rx="26" ry="30" fill="#8C5A2B" />
            <ellipse cx="0" cy="1" rx="22" ry="26" fill="#B5793F" />
            <ellipse cx="-7" cy="-9" rx="7" ry="9" fill="#E2B07A" opacity="0.9" />
            <ellipse cx="6" cy="10" rx="5" ry="4" fill="#D49A5E" opacity="0.55" />
          </g>

          {/* Avocado */}
          <g className="pilot-cannon-avo">
            <ellipse cx="556" cy="392" rx="78" ry="12" fill="#1A2A4A" opacity="0.10" />

            {/* arms */}
            <path d="M468 286 C444 278 432 262 438 246" stroke="#3E7A3A" strokeWidth="12" strokeLinecap="round" fill="none" />
            <circle cx="438" cy="242" r="10" fill="#8ED081" stroke="#3E7A3A" strokeWidth="4" />
            <path d="M644 286 C668 278 680 262 674 246" stroke="#3E7A3A" strokeWidth="12" strokeLinecap="round" fill="none" />
            <circle cx="674" cy="242" r="10" fill="#8ED081" stroke="#3E7A3A" strokeWidth="4" />

            {/* feet */}
            <ellipse cx="526" cy="378" rx="20" ry="10" fill="#FF6B6B" stroke="#E55A5A" strokeWidth="3" />
            <ellipse cx="586" cy="378" rx="20" ry="10" fill="#FF6B6B" stroke="#E55A5A" strokeWidth="3" />

            {/* body */}
            <path
              d="M556 78 C592 78 612 108 614 138 C616 164 646 178 648 222 C650 272 610 312 556 312 C502 312 462 272 464 222 C466 178 496 164 498 138 C500 108 520 78 556 78 Z"
              fill="#5DAE52"
              stroke="#3E7A3A"
              strokeWidth="6"
              strokeLinejoin="round"
            />
            <path
              d="M556 98 C584 98 598 122 600 148 C602 172 630 186 632 222 C634 262 600 292 556 292 C512 292 478 262 480 222 C482 186 510 172 512 148 C514 122 528 98 556 98 Z"
              fill="#DDF3B0"
            />

            {/* leaf */}
            <path
              d="M552 84 C546 62 562 54 582 60 C576 76 568 84 552 84 Z"
              fill="#4ECDC4"
              stroke="#3BB5AD"
              strokeWidth="3"
              strokeLinejoin="round"
            />

            {/* empty pit hollow */}
            <g className="pilot-cannon-hollow">
              <ellipse cx="556" cy="262" rx="36" ry="32" fill="#8FBF78" />
              <ellipse cx="556" cy="266" rx="30" ry="26" fill="#6E9A58" />
              <ellipse cx="556" cy="270" rx="22" ry="18" fill="#547844" />
              <ellipse cx="548" cy="258" rx="8" ry="5" fill="#A9D492" opacity="0.7" />
            </g>

            {/* seated pit after impact */}
            <g className="pilot-cannon-seated">
              <ellipse cx="556" cy="262" rx="32" ry="29" fill="#8C5A2B" stroke="#6E4520" strokeWidth="4" />
              <ellipse cx="546" cy="252" rx="9" ry="7" fill="#E2B07A" opacity="0.9" />
            </g>

            {/* goggle strap */}
            <path d="M476 176 C500 160 612 160 636 176" stroke="#1A2A4A" strokeWidth="10" strokeLinecap="round" fill="none" />

            {/* goggles */}
            <rect x="492" y="150" width="56" height="48" rx="22" fill="#FFD93D" stroke="#1A2A4A" strokeWidth="5" />
            <rect x="564" y="150" width="56" height="48" rx="22" fill="#FFD93D" stroke="#1A2A4A" strokeWidth="5" />
            <rect x="546" y="166" width="20" height="10" rx="5" fill="#1A2A4A" />
            <circle cx="520" cy="174" r="16" fill="#BDEFF0" stroke="#3BB5AD" strokeWidth="3" />
            <circle cx="592" cy="174" r="16" fill="#BDEFF0" stroke="#3BB5AD" strokeWidth="3" />

            {/* waiting eyes */}
            <g className="pilot-cannon-eyes-wait">
              <circle cx="522" cy="176" r="7" fill="#1A2A4A" />
              <circle cx="594" cy="176" r="7" fill="#1A2A4A" />
              <circle cx="525" cy="173" r="2.4" fill="#FFFFFF" />
              <circle cx="597" cy="173" r="2.4" fill="#FFFFFF" />
            </g>

            {/* smiling crinkled eyes */}
            <g className="pilot-cannon-eyes-smile">
              <path d="M508 178 Q520 164 532 178" stroke="#1A2A4A" strokeWidth="5" strokeLinecap="round" fill="none" />
              <path d="M580 178 Q592 164 604 178" stroke="#1A2A4A" strokeWidth="5" strokeLinecap="round" fill="none" />
            </g>

            <path className="pilot-cannon-gleam" d="M510 166 L518 160" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
            <path className="pilot-cannon-gleam" d="M582 166 L590 160" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />

            {/* cheeks */}
            <ellipse className="pilot-cannon-cheek" cx="500" cy="214" rx="11" ry="7" fill="#FF9B9B" />
            <ellipse className="pilot-cannon-cheek" cx="612" cy="214" rx="11" ry="7" fill="#FF9B9B" />

            {/* waiting mouth */}
            <ellipse className="pilot-cannon-mouth-wait" cx="556" cy="214" rx="8" ry="10" fill="#1A2A4A" />

            {/* big smile */}
            <g className="pilot-cannon-mouth-smile">
              <path
                d="M530 206 Q556 238 582 206 Q556 222 530 206 Z"
                fill="#1A2A4A"
              />
              <path d="M540 214 Q556 228 572 214" stroke="#FF8E8E" strokeWidth="4" strokeLinecap="round" fill="none" />
            </g>

            {/* 0 badge */}
            <circle cx="624" cy="286" r="22" fill="#FF6B6B" stroke="#FFFFFF" strokeWidth="4" />
            <ellipse cx="624" cy="286" rx="8" ry="11" fill="none" stroke="#FFFFFF" strokeWidth="4" />
          </g>

          {/* impact ring + sparks */}
          <g className="pilot-cannon-impact" aria-hidden="true">
            <circle cx="556" cy="262" r="28" fill="none" stroke="#FFD93D" strokeWidth="6" />
            <path d="M556 214 L556 198" stroke="#FF6B6B" strokeWidth="5" strokeLinecap="round" />
            <path d="M604 236 L618 224" stroke="#4ECDC4" strokeWidth="5" strokeLinecap="round" />
            <path d="M508 236 L494 224" stroke="#FFD93D" strokeWidth="5" strokeLinecap="round" />
            <path d="M612 286 L628 292" stroke="#FF6B6B" strokeWidth="5" strokeLinecap="round" />
            <path d="M500 286 L484 292" stroke="#4ECDC4" strokeWidth="5" strokeLinecap="round" />
          </g>

          <text
            className="pilot-cannon-thump"
            x="556"
            y="64"
            textAnchor="middle"
            fontFamily="Fredoka, Nunito, sans-serif"
            fontWeight="700"
            fontSize="34"
            fill="#FF6B6B"
            stroke="#FFFFFF"
            strokeWidth="6"
            paintOrder="stroke"
          >
            THUMP!
          </text>
        </svg>

        <Sparkle className="pilot-intro-sparkle pilot-intro-sparkle-1" />
        <Sparkle className="pilot-intro-sparkle pilot-intro-sparkle-2" />
        <Sparkle className="pilot-intro-sparkle pilot-intro-sparkle-3" />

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
