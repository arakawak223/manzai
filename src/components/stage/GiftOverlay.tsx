"use client";

import { ActiveGift } from "@/lib/manzai-types";

interface GiftOverlayProps {
  gifts: ActiveGift[];
}

export default function GiftOverlay({ gifts }: GiftOverlayProps) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {gifts.map((gift) => (
        <span
          key={gift.id}
          className="absolute text-2xl sm:text-3xl"
          style={{
            left: `${gift.x}%`,
            top: `${gift.y}%`,
            transform: `translate(-50%, -50%) rotate(${gift.rotation}deg)`,
            transition: "none",
          }}
        >
          {gift.item.emoji}
        </span>
      ))}
    </div>
  );
}
