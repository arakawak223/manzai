"use client";

import { DialogueLine, ActiveGift } from "@/lib/manzai-types";
import Avatar from "./Avatar";
import DialogueBubble from "./DialogueBubble";
import GiftOverlay from "./GiftOverlay";

interface StageProps {
  currentLine: DialogueLine | null;
  activeGifts: ActiveGift[];
}

export default function Stage({ currentLine, activeGifts }: StageProps) {
  return (
    <div className="relative mx-auto w-full max-w-2xl overflow-hidden rounded-xl bg-gradient-to-b from-amber-900 via-amber-800 to-amber-950 shadow-2xl">
      {/* Curtains */}
      <div className="absolute left-0 top-0 h-full w-6 bg-gradient-to-r from-red-900 to-transparent opacity-80 sm:w-10" />
      <div className="absolute right-0 top-0 h-full w-6 bg-gradient-to-l from-red-900 to-transparent opacity-80 sm:w-10" />

      {/* Top curtain valance */}
      <div className="h-6 bg-gradient-to-b from-red-800 to-red-900 sm:h-8">
        <div className="flex h-full items-end justify-center">
          <svg viewBox="0 0 200 20" className="h-4 w-48 sm:w-64" preserveAspectRatio="none">
            <path d="M0,0 Q25,20 50,0 Q75,20 100,0 Q125,20 150,0 Q175,20 200,0" fill="none" stroke="#7f1d1d" strokeWidth="3" />
          </svg>
        </div>
      </div>

      {/* Stage area */}
      <div className="relative min-h-[350px] px-4 py-6 sm:min-h-[400px] sm:px-8">
        {/* Spotlight effects */}
        <div className="absolute left-1/4 top-0 h-full w-1/4 bg-gradient-to-b from-yellow-200/10 to-transparent" />
        <div className="absolute right-1/4 top-0 h-full w-1/4 bg-gradient-to-b from-yellow-200/10 to-transparent" />

        {/* Dialogue bubbles */}
        <div className="relative mb-4 min-h-[80px]">
          <DialogueBubble
            text={currentLine?.role === "boke" ? currentLine.text : ""}
            role="boke"
            isVisible={currentLine?.role === "boke"}
          />
          <DialogueBubble
            text={currentLine?.role === "tsukkomi" ? currentLine.text : ""}
            role="tsukkomi"
            isVisible={currentLine?.role === "tsukkomi"}
          />
        </div>

        {/* Avatars */}
        <div className="flex items-end justify-around px-2 sm:px-8">
          <Avatar
            role="boke"
            expression={currentLine?.role === "boke" ? currentLine.expression : "neutral"}
            gesture={currentLine?.role === "boke" ? currentLine.gesture : "none"}
            isSpeaking={currentLine?.role === "boke"}
          />

          {/* Center microphone */}
          <div className="flex flex-col items-center">
            <div className="h-2 w-2 rounded-full bg-gray-400" />
            <div className="h-24 w-0.5 bg-gray-500 sm:h-32" />
            <div className="h-1 w-6 rounded bg-gray-600" />
          </div>

          <Avatar
            role="tsukkomi"
            expression={currentLine?.role === "tsukkomi" ? currentLine.expression : "neutral"}
            gesture={currentLine?.role === "tsukkomi" ? currentLine.gesture : "none"}
            isSpeaking={currentLine?.role === "tsukkomi"}
          />
        </div>

        {/* Stage floor */}
        <div className="mt-4 h-2 rounded bg-gradient-to-r from-amber-950 via-amber-700 to-amber-950" />

        {/* Gift overlay */}
        <GiftOverlay gifts={activeGifts} />
      </div>
    </div>
  );
}
