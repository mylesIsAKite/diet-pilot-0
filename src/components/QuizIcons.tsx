import type { DietStyle } from "../lib/types";
import type { TargetBodyLook, WorkoutStyle } from "../lib/onboarding";

interface IconProps {
  size?: number;
}

export function BodyLookIcon({
  look,
  size = 36,
}: IconProps & { look: TargetBodyLook }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 40 40",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "square" as const,
    strokeLinejoin: "miter" as const,
  };

  switch (look) {
    case "lean":
      return (
        <svg {...common} aria-hidden="true">
          <circle cx="20" cy="8" r="3.5" />
          <path d="M15 15 L25 15 L23 26 L17 26 Z" />
          <path d="M17 26 L15 36 M23 26 L25 36" />
          <path d="M15 15 L12 24 M25 15 L28 24" />
        </svg>
      );
    case "athletic":
      return (
        <svg {...common} aria-hidden="true">
          <circle cx="20" cy="8" r="3.5" />
          <path d="M13 15 L27 15 L24 26 L16 26 Z" />
          <path d="M16 26 L14 36 M24 26 L26 36" />
          <path d="M13 15 L9 22 M27 15 L31 22" />
          <path d="M17 20 L23 20" />
        </svg>
      );
    case "muscular":
      return (
        <svg {...common} aria-hidden="true">
          <circle cx="20" cy="8" r="3.5" />
          <path d="M11 14 L29 14 L25 26 L15 26 Z" />
          <path d="M15 26 L13 36 M25 26 L27 36" />
          <path d="M11 14 L7 19 L9 25 M29 14 L33 19 L31 25" />
          <path d="M16 18 L24 18 M17 22 L23 22" />
        </svg>
      );
    case "power_strong":
      return (
        <svg {...common} aria-hidden="true">
          <path d="M5 13 L35 13" />
          <rect x="6" y="9" width="3" height="8" />
          <rect x="31" y="9" width="3" height="8" />
          <circle cx="20" cy="8" r="3" />
          <path d="M13 16 L27 16 L25 27 L15 27 Z" />
          <path d="M15 27 L12 36 M25 27 L28 36" />
        </svg>
      );
    case "active_mobile":
      return (
        <svg {...common} aria-hidden="true">
          <circle cx="20" cy="9" r="3.5" />
          <path d="M11 17 L20 15 L29 17" />
          <path d="M20 15 L20 26" />
          <path d="M20 26 L13 35 M20 26 L27 35" />
          <circle cx="20" cy="20" r="15" strokeDasharray="3 3" opacity="0.45" />
        </svg>
      );
    case "gentle_recovery":
      return (
        <svg {...common} aria-hidden="true">
          <polygon points="20,5 33,12.5 33,27.5 20,35 7,27.5 7,12.5" />
          <path d="M20 13 L20 27 M13 20 L27 20" />
        </svg>
      );
  }
}

export function WorkoutStyleIcon({
  style,
  size = 36,
}: IconProps & { style: WorkoutStyle }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 40 40",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "square" as const,
    strokeLinejoin: "miter" as const,
  };

  switch (style) {
    case "beginner_gym":
      return (
        <svg {...common} aria-hidden="true">
          <rect x="8" y="8" width="24" height="24" />
          <path d="M14 8 L14 32 M26 8 L26 32" />
          <rect x="16" y="15" width="8" height="4" />
          <rect x="16" y="21" width="8" height="4" />
        </svg>
      );
    case "home_calisthenics":
      return (
        <svg {...common} aria-hidden="true">
          <path d="M6 18 L20 7 L34 18" />
          <path d="M10 16 L10 33 L30 33 L30 16" />
          <path d="M15 24 L25 24 M20 19 L20 29" />
        </svg>
      );
    case "strength_power":
      return (
        <svg {...common} aria-hidden="true">
          <path d="M4 20 L36 20" />
          <rect x="6" y="12" width="4" height="16" />
          <rect x="11" y="15" width="3" height="10" />
          <rect x="26" y="15" width="3" height="10" />
          <rect x="30" y="12" width="4" height="16" />
        </svg>
      );
    case "bodybuilding":
      return (
        <svg {...common} aria-hidden="true">
          <circle cx="20" cy="7" r="3.2" />
          <path d="M10 13 L30 13 L26 24 L14 24 Z" />
          <path d="M10 13 L5 17 L8 22 M30 13 L35 17 L32 22" />
          <path d="M14 24 L13 35 M26 24 L27 35" />
          <path d="M20 13 L20 24" strokeDasharray="2 2" />
          <path d="M16 18 L24 18" />
        </svg>
      );
    case "low_impact_safe":
      return (
        <svg {...common} aria-hidden="true">
          <path d="M20 6 L32 11 L32 21 C32 28 26 33 20 35 C14 33 8 28 8 21 L8 11 Z" />
          <path d="M15 20 L18.5 23.5 L25.5 16.5" />
        </svg>
      );
    case "stay_active":
      return (
        <svg {...common} aria-hidden="true">
          <polyline points="5,22 12,22 16,11 22,29 26,18 30,22 35,22" />
          <rect x="5" y="6" width="30" height="28" opacity="0.35" />
        </svg>
      );
  }
}

export function DietStyleIcon({
  diet,
  size = 32,
}: IconProps & { diet: DietStyle }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 36 36",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "square" as const,
    strokeLinejoin: "miter" as const,
  };

  switch (diet) {
    case "high_protein":
      return (
        <svg {...common} aria-hidden="true">
          <polygon points="18,4 31,11.5 31,24.5 18,32 5,24.5 5,11.5" />
          <path d="M13 23 L13 13 L20 13 C22.5 13 23.5 14.5 23.5 16.5 C23.5 18.5 22.5 20 20 20 L13 20" />
        </svg>
      );
    case "keto":
      return (
        <svg {...common} aria-hidden="true">
          <path d="M18 5 C24 12 28 17 28 22 C28 27.5 23.5 31 18 31 C12.5 31 8 27.5 8 22 C8 17 12 12 18 5 Z" />
          <circle cx="18" cy="22" r="4" />
        </svg>
      );
    case "vegetarian":
    case "vegan":
      return (
        <svg {...common} aria-hidden="true">
          <path d="M8 28 C8 15 16 8 28 8 C28 20 21 28 8 28 Z" />
          <path d="M8 28 L22 14" />
          {diet === "vegan" && <circle cx="25" cy="11" r="2" />}
        </svg>
      );
    case "pescatarian":
      return (
        <svg {...common} aria-hidden="true">
          <path d="M5 18 C11 10 21 10 27 18 C21 26 11 26 5 18 Z" />
          <path d="M27 18 L32 13 L32 23 Z" />
          <circle cx="12" cy="17" r="1.2" fill="currentColor" />
        </svg>
      );
    case "halal":
    case "kosher":
      return (
        <svg {...common} aria-hidden="true">
          <rect x="6" y="6" width="24" height="24" />
          <path d="M12 18 L16 22 L24 14" />
        </svg>
      );
    case "standard":
    default:
      return (
        <svg {...common} aria-hidden="true">
          <circle cx="18" cy="18" r="12" />
          <path d="M18 6 L18 18 L28 24" />
          <path d="M18 18 L8 24" />
        </svg>
      );
  }
}
