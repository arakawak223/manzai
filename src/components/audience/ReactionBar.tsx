"use client";

import { ReactionType, ReactionState } from "@/lib/manzai-types";

interface ReactionBarProps {
  reactions: ReactionState;
  onReaction: (type: ReactionType) => void;
  disabled: boolean;
}

const BUTTONS: { type: ReactionType; emoji: string; label: string; color: string }[] = [
  { type: "laugh", emoji: "😂", label: "笑い", color: "from-yellow-400 to-orange-400 hover:from-yellow-300 hover:to-orange-300" },
  { type: "applause", emoji: "👏", label: "拍手", color: "from-green-400 to-emerald-500 hover:from-green-300 hover:to-emerald-400" },
  { type: "heckle", emoji: "🤨", label: "ヤジ", color: "from-purple-400 to-indigo-500 hover:from-purple-300 hover:to-indigo-400" },
];

export default function ReactionBar({ reactions, onReaction, disabled }: ReactionBarProps) {
  return (
    <div className="flex items-center justify-center gap-3 sm:gap-4">
      {BUTTONS.map((btn) => (
        <button
          key={btn.type}
          onClick={() => onReaction(btn.type)}
          disabled={disabled}
          className={`flex flex-col items-center gap-1 rounded-xl bg-gradient-to-br ${btn.color} px-4 py-2 shadow-md transition-all active:scale-95 disabled:opacity-50 disabled:grayscale sm:px-6 sm:py-3`}
        >
          <span className="text-2xl sm:text-3xl">{btn.emoji}</span>
          <span className="text-xs font-bold text-white">{btn.label}</span>
          <span className="rounded-full bg-white/30 px-2 py-0.5 text-xs font-mono text-white">
            {reactions[btn.type]}
          </span>
        </button>
      ))}
    </div>
  );
}
