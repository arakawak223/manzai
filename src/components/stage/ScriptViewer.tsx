"use client";

import { DialogueLine } from "@/lib/manzai-types";

interface ScriptViewerProps {
  lines: DialogueLine[];
  currentIndex: number;
  onClose: () => void;
}

const EXPRESSION_LABELS: Record<string, string> = {
  neutral: "",
  happy: "（嬉しそうに）",
  surprised: "（驚いて）",
  angry: "（怒って）",
  confused: "（困惑して）",
  smug: "（ドヤ顔で）",
  embarrassed: "（照れながら）",
};

const GESTURE_LABELS: Record<string, string> = {
  none: "",
  point: "【指差し】",
  wave: "【手を振る】",
  slap: "【ツッコミ叩き】",
  bow: "【お辞儀】",
  shrug: "【肩をすくめる】",
};

export default function ScriptViewer({ lines, currentIndex, onClose }: ScriptViewerProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="max-h-[80vh] w-full max-w-2xl overflow-hidden rounded-xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b px-5 py-3">
          <h2 className="text-lg font-bold text-gray-800">台本</h2>
          <button
            onClick={onClose}
            className="rounded-lg px-3 py-1 text-sm text-gray-500 transition-colors hover:bg-gray-100"
          >
            閉じる
          </button>
        </div>

        {/* Script body */}
        <div className="overflow-y-auto p-5" style={{ maxHeight: "calc(80vh - 56px)" }}>
          {lines.map((line, i) => {
            const isCurrent = i === currentIndex;
            const isPast = i < currentIndex;
            const isBoke = line.role === "boke";
            const expr = EXPRESSION_LABELS[line.expression] || "";
            const gesture = GESTURE_LABELS[line.gesture] || "";

            return (
              <div
                key={i}
                className={`mb-3 flex gap-3 rounded-lg p-2 transition-colors ${
                  isCurrent
                    ? "bg-amber-50 ring-2 ring-amber-300"
                    : isPast
                      ? "opacity-60"
                      : ""
                }`}
              >
                {/* Line number */}
                <span className="mt-0.5 w-6 shrink-0 text-right text-xs text-gray-300">
                  {i + 1}
                </span>

                {/* Role label */}
                <span
                  className={`mt-0.5 shrink-0 rounded px-1.5 py-0.5 text-xs font-bold text-white ${
                    isBoke ? "bg-red-500" : "bg-blue-500"
                  }`}
                >
                  {isBoke ? "あちら" : "こちら"}
                </span>

                {/* Dialogue */}
                <div className="min-w-0 flex-1">
                  {(expr || gesture) && (
                    <span className="text-xs text-gray-400">
                      {gesture}{expr}{" "}
                    </span>
                  )}
                  <span className="text-sm text-gray-800">{line.text}</span>
                </div>
              </div>
            );
          })}

          {lines.length === 0 && (
            <p className="text-center text-sm text-gray-400">
              まだ台本が生成されていません
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
