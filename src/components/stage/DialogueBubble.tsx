"use client";

import { useState, useEffect } from "react";
import { AvatarRole } from "@/lib/manzai-types";

interface DialogueBubbleProps {
  text: string;
  role: AvatarRole;
  isVisible: boolean;
}

export default function DialogueBubble({ text, role, isVisible }: DialogueBubbleProps) {
  const [displayText, setDisplayText] = useState("");

  useEffect(() => {
    if (!isVisible || !text) {
      setDisplayText("");
      return;
    }

    setDisplayText("");
    let index = 0;

    const interval = setInterval(() => {
      index++;
      setDisplayText(text.slice(0, index));
      if (index >= text.length) {
        clearInterval(interval);
      }
    }, 50);

    return () => clearInterval(interval);
  }, [text, isVisible]);

  if (!isVisible || !text) return null;

  const isBoke = role === "boke";

  return (
    <div
      className={`animate-fadeIn absolute top-0 max-w-[45%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-lg ${
        isBoke
          ? "left-2 bg-red-50 text-red-900 sm:left-4"
          : "right-2 bg-blue-50 text-blue-900 sm:right-4"
      }`}
    >
      {/* Speech bubble tail */}
      <div
        className={`absolute -bottom-2 h-4 w-4 rotate-45 ${
          isBoke
            ? "left-8 bg-red-50"
            : "right-8 bg-blue-50"
        }`}
      />
      <p className="relative z-10 font-medium">{displayText}</p>
    </div>
  );
}
