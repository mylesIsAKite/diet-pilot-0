interface PilotMascotProps {
  size?: number;
  className?: string;
  mood?: "happy" | "cheer";
  title?: string;
}

/**
 * "Pilot" — the Diet Pilot 0 mascot: a cheerful cartoon avocado wearing
 * pilot goggles and a tiny "0" badge.
 */
export function PilotMascot({
  size = 220,
  className,
  mood = "happy",
  title = "Pilot, the Diet Pilot 0 avocado mascot",
}: PilotMascotProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 240 240"
      role="img"
      aria-label={title}
      xmlns="http://www.w3.org/2000/svg"
    >
      <ellipse cx="120" cy="224" rx="62" ry="9" fill="#1A2A4A" opacity="0.10" />

      {/* little arms */}
      <path
        d="M52 140 C34 136 26 124 30 112"
        stroke="#3E7A3A"
        strokeWidth="11"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="30" cy="110" r="9" fill="#8ED081" stroke="#3E7A3A" strokeWidth="4" />
      {mood === "cheer" ? (
        <>
          <path
            d="M188 134 C206 124 212 108 206 94"
            stroke="#3E7A3A"
            strokeWidth="11"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx="205" cy="91" r="9" fill="#8ED081" stroke="#3E7A3A" strokeWidth="4" />
        </>
      ) : (
        <>
          <path
            d="M188 142 C206 146 214 136 212 124"
            stroke="#3E7A3A"
            strokeWidth="11"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx="212" cy="121" r="9" fill="#8ED081" stroke="#3E7A3A" strokeWidth="4" />
        </>
      )}

      {/* feet */}
      <ellipse cx="94" cy="214" rx="17" ry="9" fill="#FF6B6B" stroke="#E55A5A" strokeWidth="3" />
      <ellipse cx="146" cy="214" rx="17" ry="9" fill="#FF6B6B" stroke="#E55A5A" strokeWidth="3" />

      {/* avocado body */}
      <path
        d="M120 18 C150 18 166 44 168 70 C170 92 196 104 198 142 C200 184 166 212 120 212 C74 212 40 184 42 142 C44 104 70 92 72 70 C74 44 90 18 120 18 Z"
        fill="#5DAE52"
        stroke="#3E7A3A"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path
        d="M120 34 C142 34 153 54 155 76 C157 98 182 110 183 142 C185 176 157 198 120 198 C83 198 55 176 57 142 C58 110 83 98 85 76 C87 54 98 34 120 34 Z"
        fill="#DDF3B0"
      />

      {/* leaf */}
      <path
        d="M118 22 C112 6 124 0 140 4 C136 16 130 22 118 22 Z"
        fill="#4ECDC4"
        stroke="#3BB5AD"
        strokeWidth="3"
        strokeLinejoin="round"
      />

      {/* pit belly */}
      <ellipse cx="120" cy="160" rx="30" ry="27" fill="#B5793F" stroke="#8C5A2B" strokeWidth="4" />
      <ellipse cx="111" cy="151" rx="8" ry="6" fill="#D49A5E" opacity="0.8" />

      {/* goggle strap */}
      <path d="M50 92 C70 80 170 80 190 92" stroke="#1A2A4A" strokeWidth="9" strokeLinecap="round" fill="none" />

      {/* goggles */}
      <rect x="66" y="70" width="48" height="42" rx="20" fill="#FFD93D" stroke="#1A2A4A" strokeWidth="5" />
      <rect x="126" y="70" width="48" height="42" rx="20" fill="#FFD93D" stroke="#1A2A4A" strokeWidth="5" />
      <rect x="112" y="84" width="16" height="9" rx="4" fill="#1A2A4A" />
      <circle cx="90" cy="91" r="14" fill="#BDEFF0" stroke="#3BB5AD" strokeWidth="3" />
      <circle cx="150" cy="91" r="14" fill="#BDEFF0" stroke="#3BB5AD" strokeWidth="3" />
      {/* eyes */}
      <circle cx="92" cy="93" r="6.5" fill="#1A2A4A" />
      <circle cx="152" cy="93" r="6.5" fill="#1A2A4A" />
      <circle cx="94.5" cy="90.5" r="2.3" fill="#FFFFFF" />
      <circle cx="154.5" cy="90.5" r="2.3" fill="#FFFFFF" />
      {/* lens shine */}
      <path d="M82 84 L88 80" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
      <path d="M142 84 L148 80" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />

      {/* cheeks */}
      <ellipse cx="76" cy="124" rx="9" ry="5.5" fill="#FF9B9B" opacity="0.85" />
      <ellipse cx="164" cy="124" rx="9" ry="5.5" fill="#FF9B9B" opacity="0.85" />

      {/* smile */}
      <path
        d="M106 122 Q120 136 134 122"
        stroke="#1A2A4A"
        strokeWidth="4.5"
        strokeLinecap="round"
        fill="none"
      />

      {/* "0" badge */}
      <circle cx="176" cy="176" r="20" fill="#FF6B6B" stroke="#FFFFFF" strokeWidth="4" />
      <ellipse cx="176" cy="176" rx="7" ry="10" fill="none" stroke="#FFFFFF" strokeWidth="4" />
    </svg>
  );
}

type IconName =
  | "calories"
  | "protein"
  | "carbs"
  | "fat"
  | "groceries"
  | "workout"
  | "snack"
  | "dessert"
  | "beginner"
  | "quiz"
  | "progress"
  | "community";

export function PlayIcon({ name, size = 40 }: { name: IconName; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 48 48",
    "aria-hidden": true as const,
    xmlns: "http://www.w3.org/2000/svg",
  };
  switch (name) {
    case "calories":
      return (
        <svg {...common}>
          <path d="M24 4c2 8 12 11 12 22a12 12 0 0 1-24 0c0-6 3-9 5-12 1 3 3 4 4 4-1-6 1-10 3-14z" fill="#FF6B6B" stroke="#E55A5A" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M24 24c1 3 5 4 5 9a5 5 0 0 1-10 0c0-3 2-4 3-6 .5 1.5 1.5 1.5 2-3z" fill="#FFD93D" />
        </svg>
      );
    case "protein":
      return (
        <svg {...common}>
          <ellipse cx="24" cy="26" rx="17" ry="12" fill="#FF8E72" stroke="#E55A5A" strokeWidth="2.5" />
          <path d="M12 26c4-6 20-6 24 0" stroke="#FFFFFF" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.7" />
          <circle cx="38" cy="14" r="5" fill="#FFF8F0" stroke="#E5C9A8" strokeWidth="2" />
        </svg>
      );
    case "carbs":
      return (
        <svg {...common}>
          <path d="M8 30c0-10 7-18 16-18s16 8 16 18c0 3-2 5-5 5H13c-3 0-5-2-5-5z" fill="#F2B35E" stroke="#D8943D" strokeWidth="2.5" />
          <path d="M18 18l3 5M25 16l1 6M31 19l-2 5" stroke="#FFF1D6" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case "fat":
      return (
        <svg {...common}>
          <ellipse cx="24" cy="27" rx="16" ry="13" fill="#7BC96F" stroke="#3E7A3A" strokeWidth="2.5" />
          <ellipse cx="24" cy="27" rx="6" ry="6" fill="#B5793F" />
          <path d="M24 14c-2-6 3-9 8-8-1 4-4 7-8 8z" fill="#4ECDC4" />
        </svg>
      );
    case "groceries":
      return (
        <svg {...common}>
          <path d="M9 17h30l-3 23a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3z" fill="#4ECDC4" stroke="#3BB5AD" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M17 18c0-6 3-10 7-10s7 4 7 10" stroke="#1A2A4A" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M18 8c-2-4 2-6 5-4M30 7c3-3 6 0 4 3" stroke="#7BC96F" strokeWidth="3" strokeLinecap="round" fill="none" />
          <circle cx="19" cy="30" r="2.5" fill="#FFFFFF" />
          <circle cx="29" cy="30" r="2.5" fill="#FFFFFF" />
          <path d="M19 35q5 4 10 0" stroke="#FFFFFF" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </svg>
      );
    case "workout":
      return (
        <svg {...common}>
          <rect x="6" y="20" width="36" height="8" rx="4" fill="#1A2A4A" />
          <rect x="8" y="13" width="8" height="22" rx="3" fill="#FF6B6B" stroke="#E55A5A" strokeWidth="2" />
          <rect x="32" y="13" width="8" height="22" rx="3" fill="#FF6B6B" stroke="#E55A5A" strokeWidth="2" />
          <rect x="3" y="17" width="5" height="14" rx="2" fill="#FFD93D" />
          <rect x="40" y="17" width="5" height="14" rx="2" fill="#FFD93D" />
        </svg>
      );
    case "snack":
      return (
        <svg {...common}>
          <path d="M24 12c8 0 13 7 13 16s-5 14-13 14-13-5-13-14 5-16 13-16z" fill="#FF6B6B" stroke="#E55A5A" strokeWidth="2.5" />
          <path d="M24 12c-1-4 1-7 4-8" stroke="#8C5A2B" strokeWidth="3" strokeLinecap="round" fill="none" />
          <path d="M25 9c3-5 9-5 11-2-3 4-7 5-11 2z" fill="#7BC96F" />
        </svg>
      );
    case "dessert":
      return (
        <svg {...common}>
          <path d="M12 24h24l-3 16a3 3 0 0 1-3 2H18a3 3 0 0 1-3-2z" fill="#4ECDC4" stroke="#3BB5AD" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M11 24c0-6 5-9 8-8 1-6 9-8 12-3 4-1 7 3 6 7 2 1 2 4 0 4H11z" fill="#FFF1F1" stroke="#FFB3B3" strokeWidth="2" />
          <circle cx="24" cy="9" r="3.5" fill="#FF6B6B" />
        </svg>
      );
    case "beginner":
      return (
        <svg {...common}>
          <path d="M24 42S8 32 8 20a8 8 0 0 1 16-3 8 8 0 0 1 16 3c0 12-16 22-16 22z" fill="#FF6B6B" stroke="#E55A5A" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M17 22l5 5 9-10" stroke="#FFFFFF" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "quiz":
      return (
        <svg {...common}>
          <rect x="10" y="6" width="28" height="36" rx="6" fill="#FFFFFF" stroke="#1A2A4A" strokeWidth="2.5" />
          <path d="M17 17l3 3 5-6M17 31l3 3 5-6" stroke="#4ECDC4" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M29 18h4M29 32h4" stroke="#FFD93D" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case "progress":
      return (
        <svg {...common}>
          <rect x="8" y="26" width="8" height="14" rx="3" fill="#FFD93D" />
          <rect x="20" y="18" width="8" height="22" rx="3" fill="#4ECDC4" />
          <rect x="32" y="9" width="8" height="31" rx="3" fill="#FF6B6B" />
        </svg>
      );
    case "community":
    default:
      return (
        <svg {...common}>
          <circle cx="17" cy="18" r="7" fill="#FFD93D" stroke="#E0B92A" strokeWidth="2" />
          <circle cx="31" cy="18" r="7" fill="#4ECDC4" stroke="#3BB5AD" strokeWidth="2" />
          <path d="M6 40c0-7 5-11 11-11s11 4 11 11z" fill="#FFD93D" />
          <path d="M20 40c0-7 5-11 11-11s11 4 11 11z" fill="#4ECDC4" />
        </svg>
      );
  }
}
