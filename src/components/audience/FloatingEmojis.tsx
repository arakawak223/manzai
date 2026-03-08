"use client";

interface FloatingEmojisProps {
  emojis: { id: number; emoji: string; x: number }[];
}

export default function FloatingEmojis({ emojis }: FloatingEmojisProps) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {emojis.map((e) => (
        <span
          key={e.id}
          className="animate-floatUp absolute bottom-0 text-2xl sm:text-3xl"
          style={{ left: `${e.x}%` }}
        >
          {e.emoji}
        </span>
      ))}
    </div>
  );
}
