"use client";

import { PerformanceStatus } from "@/lib/manzai-types";

interface PerformanceControlsProps {
  status: PerformanceStatus;
  currentIndex: number;
  totalLines: number;
  onPlay: () => void;
  onPause: () => void;
  onRestart: () => void;
  onBack: () => void;
}

export default function PerformanceControls({
  status,
  currentIndex,
  totalLines,
  onPlay,
  onPause,
  onRestart,
  onBack,
}: PerformanceControlsProps) {
  return (
    <div className="flex items-center justify-between gap-4">
      <button
        onClick={onBack}
        className="rounded-lg bg-gray-200 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-300"
      >
        ネタ選択に戻る
      </button>

      <div className="flex items-center gap-2">
        {status === "performing" ? (
          <button
            onClick={onPause}
            className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-amber-600"
          >
            ⏸ 一時停止
          </button>
        ) : (
          <button
            onClick={onPlay}
            disabled={status === "loading"}
            className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-amber-600 disabled:opacity-50"
          >
            {status === "finished" ? "🔄 もう一度" : "▶ 再開"}
          </button>
        )}

        {status !== "idle" && status !== "loading" && (
          <button
            onClick={onRestart}
            className="rounded-lg bg-gray-200 px-3 py-2 text-sm text-gray-600 transition-colors hover:bg-gray-300"
          >
            ⏮ 最初から
          </button>
        )}
      </div>

      <div className="text-xs text-gray-400 tabular-nums">
        {currentIndex >= 0 ? currentIndex + 1 : 0} / {totalLines}
      </div>
    </div>
  );
}
