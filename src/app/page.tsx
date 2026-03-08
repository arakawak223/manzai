"use client";

import { useState, useCallback } from "react";
import { Scenario } from "@/lib/scenarios";
import { SavedScript } from "@/lib/script-storage";
import { DialogueLine } from "@/lib/manzai-types";
import TopicSelector from "@/components/controls/TopicSelector";
import ScriptHistory from "@/components/controls/ScriptHistory";
import StagePage from "./stage/StagePage";

export default function Home() {
  const [selectedScenario, setSelectedScenario] = useState<Scenario | null>(null);
  const [replayLines, setReplayLines] = useState<DialogueLine[] | undefined>(undefined);

  const handleSelect = useCallback((scenario: Scenario) => {
    setReplayLines(undefined);
    setSelectedScenario(scenario);
  }, []);

  const handleReplay = useCallback((script: SavedScript) => {
    setReplayLines(script.lines);
    setSelectedScenario({
      id: script.scenarioId,
      title: script.scenarioTitle,
      description: "",
      emoji: script.scenarioEmoji,
    });
  }, []);

  const handleBack = useCallback(() => {
    setSelectedScenario(null);
    setReplayLines(undefined);
  }, []);

  if (selectedScenario) {
    return <StagePage scenario={selectedScenario} onBack={handleBack} replayLines={replayLines} />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50 to-orange-50">
      {/* Header */}
      <header className="border-b border-amber-200 bg-gradient-to-r from-red-800 to-red-900 px-4 py-6 shadow-lg">
        <div className="mx-auto max-w-4xl text-center">
          <h1 className="text-3xl font-bold text-amber-100 sm:text-4xl">
            🎭 漫才劇場
          </h1>
          <p className="mt-2 text-sm text-amber-200/80">
            AIアバターによる自律型漫才エンターテインメント
          </p>
        </div>
      </header>

      {/* Main */}
      <main className="mx-auto max-w-4xl px-4 py-8">
        {/* Introduction */}
        <div className="mb-8 rounded-xl bg-white/80 p-6 shadow-sm">
          <div className="flex flex-col items-center gap-4 sm:flex-row">
            <div className="flex gap-2 text-5xl">
              <span>😜</span>
              <span>😤</span>
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-800">
                「あちら」と「こちら」の漫才をお楽しみください
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                挙動不審なボケ「あちら」と、振り回されるツッコミ「こちら」。
                お題を選んで、AIが生成するリアルタイム漫才を観賞しましょう。
                笑い声や拍手でリアクションも送れます！
              </p>
            </div>
          </div>
        </div>

        {/* Topic Selection */}
        <h3 className="mb-4 text-lg font-bold text-gray-700">
          ネタを選んでください
        </h3>
        <TopicSelector onSelect={handleSelect} />

        {/* Saved scripts */}
        <ScriptHistory onReplay={handleReplay} />
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t border-amber-200 py-4 text-center text-xs text-gray-400">
        Powered by Claude AI
      </footer>
    </div>
  );
}
