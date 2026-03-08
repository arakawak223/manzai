"use client";

import { Expression, Gesture } from "@/lib/manzai-types";

interface AvatarProps {
  role: "boke" | "tsukkomi";
  expression: Expression;
  gesture: Gesture;
  isSpeaking: boolean;
}

const EXPRESSIONS: Record<Expression, { eyes: string; mouth: string; extras?: string }> = {
  neutral: {
    eyes: "M18,22 Q20,22 22,22 M28,22 Q30,22 32,22",
    mouth: "M20,32 Q25,34 30,32",
  },
  happy: {
    eyes: "M18,22 Q20,20 22,22 M28,22 Q30,20 32,22",
    mouth: "M18,31 Q25,38 32,31",
  },
  surprised: {
    eyes: "M17,20 A3,3 0 1,1 23,20 A3,3 0 1,1 17,20 M27,20 A3,3 0 1,1 33,20 A3,3 0 1,1 27,20",
    mouth: "M22,32 A3,3 0 1,1 28,32 A3,3 0 1,1 22,32",
  },
  angry: {
    eyes: "M17,21 L23,23 M27,23 L33,21",
    mouth: "M20,34 Q25,30 30,34",
  },
  confused: {
    eyes: "M18,22 Q20,22 22,22 M28,20 Q30,22 32,24",
    mouth: "M20,33 Q22,31 25,33 Q28,35 30,33",
  },
  smug: {
    eyes: "M18,23 Q20,21 22,23 M28,23 Q30,21 32,23",
    mouth: "M20,32 Q25,36 30,31",
  },
  embarrassed: {
    eyes: "M18,23 Q20,21 22,23 M28,23 Q30,21 32,23",
    mouth: "M20,33 Q25,35 30,33",
    extras: "blush",
  },
};

function getGestureClass(gesture: Gesture): string {
  switch (gesture) {
    case "slap": return "animate-slap";
    case "wave": return "animate-wave";
    case "point": return "animate-point";
    case "bow": return "animate-bow";
    case "shrug": return "animate-shrug";
    default: return "";
  }
}

export default function Avatar({ role, expression, gesture, isSpeaking }: AvatarProps) {
  const expr = EXPRESSIONS[expression] ?? EXPRESSIONS.neutral;
  const gestureClass = getGestureClass(gesture);
  const isBoke = role === "boke";

  // Colors
  const hairColor = isBoke ? "#FF6B35" : "#2D3436";
  const outfitColor = isBoke ? "#E74C3C" : "#2980B9";
  const skinColor = "#FDBCB4";

  return (
    <div className={`relative flex flex-col items-center ${gestureClass}`}>
      {/* Label */}
      <div
        className={`mb-1 rounded-full px-3 py-0.5 text-xs font-bold text-white ${
          isBoke ? "bg-red-500" : "bg-blue-500"
        }`}
      >
        {isBoke ? "あちら" : "こちら"}
      </div>

      <svg
        viewBox="0 0 50 70"
        width="120"
        height="168"
        className={`${isSpeaking ? "animate-speak" : "animate-idle"}`}
      >
        {/* Hair */}
        {isBoke ? (
          // Spiky hair for boke
          <path
            d="M15,15 L20,5 L22,14 L25,3 L28,14 L30,5 L35,15"
            fill={hairColor}
            stroke={hairColor}
            strokeWidth="2"
          />
        ) : (
          // Neat hair for tsukkomi
          <ellipse cx="25" cy="13" rx="13" ry="8" fill={hairColor} />
        )}

        {/* Head */}
        <ellipse cx="25" cy="20" rx="12" ry="13" fill={skinColor} />

        {/* Eyes */}
        <path
          d={expr.eyes}
          fill="none"
          stroke="#2D3436"
          strokeWidth="1.5"
          strokeLinecap="round"
          className="transition-all duration-300"
        />

        {/* Mouth */}
        <path
          d={expr.mouth}
          fill="none"
          stroke="#2D3436"
          strokeWidth="1.2"
          strokeLinecap="round"
          className="transition-all duration-300"
        />

        {/* Blush for embarrassed */}
        {expr.extras === "blush" && (
          <>
            <circle cx="16" cy="26" r="3" fill="#FFB6C1" opacity="0.6" />
            <circle cx="34" cy="26" r="3" fill="#FFB6C1" opacity="0.6" />
          </>
        )}

        {/* Sweat drop for surprised/confused */}
        {(expression === "surprised" || expression === "confused") && (
          <path
            d="M36,15 Q37,12 38,15 Q37,18 36,15"
            fill="#87CEEB"
            className="animate-pulse"
          />
        )}

        {/* Body */}
        <rect x="17" y="33" width="16" height="20" rx="3" fill={outfitColor} />

        {/* Arms */}
        <line
          x1="17"
          y1="36"
          x2="8"
          y2="48"
          stroke={skinColor}
          strokeWidth="3"
          strokeLinecap="round"
          className="origin-top-left transition-all duration-300"
        />
        <line
          x1="33"
          y1="36"
          x2="42"
          y2="48"
          stroke={skinColor}
          strokeWidth="3"
          strokeLinecap="round"
          className="origin-top-right transition-all duration-300"
        />

        {/* Legs */}
        <line x1="21" y1="53" x2="19" y2="65" stroke="#2D3436" strokeWidth="3" strokeLinecap="round" />
        <line x1="29" y1="53" x2="31" y2="65" stroke="#2D3436" strokeWidth="3" strokeLinecap="round" />

        {/* Shoes */}
        <ellipse cx="18" cy="66" rx="4" ry="2" fill="#2D3436" />
        <ellipse cx="32" cy="66" rx="4" ry="2" fill="#2D3436" />
      </svg>
    </div>
  );
}
