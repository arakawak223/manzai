"use client";

import { useState, useCallback, useRef } from "react";
import { ReactionType, ReactionState } from "@/lib/manzai-types";

export function useReactions() {
  const [reactions, setReactions] = useState<ReactionState>({
    laugh: 0,
    applause: 0,
    heckle: 0,
  });
  const [floatingEmojis, setFloatingEmojis] = useState<
    { id: number; emoji: string; x: number }[]
  >([]);
  const lastReactionTime = useRef(0);
  const emojiIdRef = useRef(0);

  const EMOJI_MAP: Record<ReactionType, string> = {
    laugh: "😂",
    applause: "👏",
    heckle: "🤨",
  };

  const addReaction = useCallback(
    (type: ReactionType) => {
      const now = Date.now();
      if (now - lastReactionTime.current < 300) return; // throttle
      lastReactionTime.current = now;

      setReactions((prev) => ({ ...prev, [type]: prev[type] + 1 }));

      const id = emojiIdRef.current++;
      const x = 20 + Math.random() * 60; // 20-80% of width
      setFloatingEmojis((prev) => [
        ...prev,
        { id, emoji: EMOJI_MAP[type], x },
      ]);

      // Remove after animation
      setTimeout(() => {
        setFloatingEmojis((prev) => prev.filter((e) => e.id !== id));
      }, 2000);
    },
    []
  );

  const resetReactions = useCallback(() => {
    setReactions({ laugh: 0, applause: 0, heckle: 0 });
  }, []);

  return { reactions, floatingEmojis, addReaction, resetReactions };
}
