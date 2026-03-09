"use client";

import { useEffect, useState } from "react";
import { Scenario } from "@/lib/scenarios";
import { DialogueLine } from "@/lib/manzai-types";
import { saveScript } from "@/lib/script-storage";
import { useManzaiStream } from "@/hooks/useManzaiStream";
import { usePerformance } from "@/hooks/usePerformance";
import { useReactions } from "@/hooks/useReactions";
import { useGiftPhysics } from "@/hooks/useGiftPhysics";
import { useTTS } from "@/hooks/useTTS";
import Stage from "@/components/stage/Stage";
import ScriptViewer from "@/components/stage/ScriptViewer";
import ReactionBar from "@/components/audience/ReactionBar";
import GiftPanel from "@/components/audience/GiftPanel";
import FloatingEmojis from "@/components/audience/FloatingEmojis";
import PerformanceControls from "@/components/controls/PerformanceControls";

interface StagePageProps {
  scenario: Scenario;
  onBack: () => void;
  replayLines?: DialogueLine[];
}

export default function StagePage({ scenario, onBack, replayLines }: StagePageProps) {
  const isReplay = !!replayLines;
  const { lines: streamLines, isLoading, error, generate } = useManzaiStream();
  const lines = isReplay ? replayLines : streamLines;
  const isStreamDone = isReplay || !isLoading;
  const tts = useTTS();
  const { status, currentIndex, currentLine, play, pause, restart, reset } =
    usePerformance(lines, isStreamDone, tts.enabled ? tts.speak : null, tts.enabled ? tts.prefetch : null);
  const { reactions, floatingEmojis, addReaction, resetReactions } = useReactions();
  const { activeGifts, throwGift } = useGiftPhysics();
  const [saved, setSaved] = useState(false);
  const [showScript, setShowScript] = useState(false);

  useEffect(() => {
    if (!isReplay) {
      generate(scenario.description);
    }
  }, [scenario, generate, isReplay]);

  const handleSave = async () => {
    if (lines.length === 0) return;
    const result = await saveScript({
      scenarioId: scenario.id,
      scenarioTitle: scenario.title,
      scenarioEmoji: scenario.emoji,
      lines,
    });
    if (result) setSaved(true);
  };

  const handleBack = () => {
    tts.stop();
    reset();
    resetReactions();
    onBack();
  };

  const handlePause = () => {
    tts.stop();
    pause();
  };

  const isPerforming = status === "performing" || status === "paused";

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 to-gray-950">
      {/* Header */}
      <header className="border-b border-gray-800 px-4 py-3">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <h1 className="text-lg font-bold text-amber-300">🎭 漫才劇場</h1>
          <div className="flex items-center gap-3">
            <span className="text-xl">{scenario.emoji}</span>
            <span className="text-sm font-medium text-gray-300">
              {scenario.title}
            </span>
            {lines.length > 0 && (
              <button
                onClick={() => setShowScript(true)}
                className="rounded-md bg-gray-700 px-3 py-1 text-xs font-medium text-gray-200 transition-colors hover:bg-gray-600"
              >
                台本を見る
              </button>
            )}
            {/* TTS toggle */}
            <button
              onClick={tts.toggle}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                tts.enabled
                  ? tts.backend === "browser"
                    ? "bg-yellow-700 text-yellow-100 hover:bg-yellow-600"
                    : "bg-emerald-700 text-emerald-100 hover:bg-emerald-600"
                  : "bg-gray-700 text-gray-400 hover:bg-gray-600"
              }`}
              title={
                tts.enabled
                  ? tts.backend === "browser"
                    ? "Gemini TTS接続不可のためブラウザ音声で代替中"
                    : "音声ON"
                  : "音声OFF"
              }
            >
              {tts.enabled
                ? tts.backend === "browser"
                  ? "⚠️ ブラウザ音声"
                  : "🔊 音声ON"
                : "🔇 音声OFF"}
            </button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="mx-auto max-w-4xl px-4 py-6">
        {/* Loading state */}
        {isLoading && lines.length === 0 && (
          <div className="mb-4 text-center">
            <div className="inline-block animate-pulse rounded-full bg-amber-500/20 px-4 py-2 text-sm text-amber-300">
              ネタを準備中...
            </div>
          </div>
        )}

        {/* Error state */}
        {error && (
          <div className="mb-4 rounded-lg bg-red-900/50 p-3 text-center text-sm text-red-300">
            エラー: {error}
          </div>
        )}

        {/* Stage */}
        <div className="relative">
          <Stage currentLine={currentLine} activeGifts={activeGifts} />
          <FloatingEmojis emojis={floatingEmojis} />
        </div>

        {/* Dialogue log */}
        {currentIndex >= 0 && (
          <div className="mx-auto mt-4 max-w-lg">
            <div className="max-h-32 overflow-y-auto rounded-lg bg-gray-800/50 p-3">
              {lines.slice(Math.max(0, currentIndex - 3), currentIndex + 1).map((line, i) => (
                <div
                  key={`${currentIndex}-${i}`}
                  className={`mb-1 text-xs ${
                    line.role === "boke"
                      ? "text-red-300"
                      : "text-blue-300"
                  } ${i === Math.min(3, currentIndex) ? "font-bold" : "opacity-50"}`}
                >
                  <span className="mr-1">
                    {line.role === "boke" ? "あちら:" : "こちら:"}
                  </span>
                  {line.text}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Audience controls */}
        <div className="mt-6 space-y-4">
          <div className="flex items-center justify-center gap-3">
            <ReactionBar
              reactions={reactions}
              onReaction={addReaction}
              disabled={!isPerforming}
            />
            <GiftPanel onThrow={throwGift} disabled={!isPerforming} />
          </div>

          <PerformanceControls
            status={status}
            currentIndex={currentIndex}
            totalLines={lines.length}
            onPlay={play}
            onPause={handlePause}
            onRestart={restart}
            onBack={handleBack}
          />
        </div>

        {/* Finished state */}
        {status === "finished" && (
          <div className="mt-6 text-center">
            <div className="inline-block animate-pulse-glow rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 px-6 py-3 text-lg font-bold text-white shadow-lg">
              👏 お疲れ様でした！ 👏
            </div>
            <div className="mt-3 text-sm text-gray-400">
              リアクション合計: 笑い {reactions.laugh} / 拍手 {reactions.applause} / ヤジ {reactions.heckle}
            </div>
            {!isReplay && (
              <button
                onClick={handleSave}
                disabled={saved}
                className="mt-3 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-emerald-500 disabled:bg-gray-600 disabled:text-gray-400"
              >
                {saved ? "保存しました" : "このネタを保存する"}
              </button>
            )}
          </div>
        )}
      </main>

      {/* Script viewer modal */}
      {showScript && (
        <ScriptViewer
          lines={lines}
          currentIndex={currentIndex}
          onClose={() => setShowScript(false)}
        />
      )}
    </div>
  );
}
