"use client";

import { useState } from "react";
import { GiftItem } from "@/lib/manzai-types";
import { gifts } from "@/lib/scenarios";

interface GiftPanelProps {
  onThrow: (item: GiftItem) => void;
  disabled: boolean;
}

export default function GiftPanel({ onThrow, disabled }: GiftPanelProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="rounded-xl bg-gradient-to-br from-pink-400 to-rose-500 px-4 py-2 text-sm font-bold text-white shadow-md transition-all hover:from-pink-300 hover:to-rose-400 active:scale-95 sm:px-6 sm:py-3"
      >
        🎁 ギフト
      </button>

      {isOpen && (
        <div className="absolute bottom-full left-1/2 mb-2 -translate-x-1/2 rounded-xl bg-white p-3 shadow-xl">
          <div className="grid grid-cols-3 gap-2">
            {gifts.map((gift) => (
              <button
                key={gift.id}
                onClick={() => {
                  onThrow(gift);
                  setIsOpen(false);
                }}
                disabled={disabled}
                className="flex flex-col items-center gap-1 rounded-lg p-2 transition-colors hover:bg-gray-100 active:scale-95 disabled:opacity-50"
              >
                <span className="text-2xl">{gift.emoji}</span>
                <span className="text-xs text-gray-600">{gift.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
