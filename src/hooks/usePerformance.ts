"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { DialogueLine, PerformanceStatus } from "@/lib/manzai-types";

// Pause AFTER TTS audio finishes before advancing to next line
const PAUSE_AFTER_MS: Record<string, number> = {
  fast: 100,
  normal: 350,
  slow: 800,
  pause: 1200,
};

function getPostSpeechPause(line: DialogueLine): number {
  return PAUSE_AFTER_MS[line.timing] ?? 350;
}

// Fallback duration when TTS is disabled (text display time)
function getFallbackDuration(line: DialogueLine): number {
  // ~60ms per character is close to natural reading speed
  const textDuration = line.text.length * 60;
  const minDuration: Record<string, number> = {
    fast: 800,
    normal: 1200,
    slow: 2500,
    pause: 1800,
  };
  return Math.max(minDuration[line.timing] ?? 1200, textDuration);
}

export type SpeakFn = ((line: DialogueLine) => Promise<void>) | null;
export type PrefetchFn = ((lines: DialogueLine[], currentIndex: number) => void) | null;

export function usePerformance(
  lines: DialogueLine[],
  isStreamDone: boolean,
  speakFn?: SpeakFn,
  prefetchFn?: PrefetchFn
) {
  const [status, setStatus] = useState<PerformanceStatus>("idle");
  const [currentIndex, setCurrentIndex] = useState(-1);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const speakFnRef = useRef(speakFn);
  speakFnRef.current = speakFn;
  const prefetchFnRef = useRef(prefetchFn);
  prefetchFnRef.current = prefetchFn;
  const linesRef = useRef(lines);
  linesRef.current = lines;

  // Monotonically increasing ID to guard against StrictMode double-invoke
  // and stale async callbacks. Each effect run gets a unique generation;
  // only the latest generation is allowed to advance state.
  const generationRef = useRef(0);

  // Derived: does the current line exist in the array?
  const hasCurrentLine = currentIndex >= 0 && currentIndex < lines.length;

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  // Auto-start when lines arrive
  useEffect(() => {
    if (lines.length > 0 && status === "idle") {
      setStatus("performing");
      setCurrentIndex(0);
    }
  }, [lines.length, status]);

  // Finish detection: stream done and we've passed the last line
  useEffect(() => {
    if (
      status === "performing" &&
      currentIndex >= 0 &&
      !hasCurrentLine &&
      isStreamDone
    ) {
      setStatus("finished");
    }
  }, [status, currentIndex, hasCurrentLine, isStreamDone]);

  // Play current line
  useEffect(() => {
    if (status !== "performing") return;
    if (!hasCurrentLine) return;

    // Claim a unique generation ID for this effect invocation
    const gen = ++generationRef.current;
    const isStale = () => generationRef.current !== gen;

    const line = linesRef.current[currentIndex];

    const playLine = async () => {
      // Prefetch upcoming lines' audio
      if (prefetchFnRef.current) {
        prefetchFnRef.current(linesRef.current, currentIndex);
      }

      // Try TTS first
      if (speakFnRef.current) {
        await speakFnRef.current(line);
        if (isStale()) return;
        // Short pause after speech before next line
        const pauseMs = getPostSpeechPause(line);
        await new Promise<void>((resolve) => {
          timerRef.current = setTimeout(resolve, pauseMs);
        });
      } else {
        // No TTS - use text-based timing
        const duration = getFallbackDuration(line);
        await new Promise<void>((resolve) => {
          timerRef.current = setTimeout(resolve, duration);
        });
      }

      if (isStale()) return;
      setCurrentIndex((prev) => prev + 1);
    };

    playLine();

    return () => {
      // Invalidate this generation so the async playLine stops
      generationRef.current++;
      clearTimer();
    };
  }, [status, currentIndex, hasCurrentLine, clearTimer]);

  const play = useCallback(() => {
    if (status === "paused") {
      setStatus("performing");
    } else if (status === "finished") {
      setCurrentIndex(0);
      setStatus("performing");
    }
  }, [status]);

  const pause = useCallback(() => {
    if (status === "performing") {
      clearTimer();
      setStatus("paused");
    }
  }, [status, clearTimer]);

  const restart = useCallback(() => {
    clearTimer();
    setCurrentIndex(0);
    setStatus("performing");
  }, [clearTimer]);

  const reset = useCallback(() => {
    clearTimer();
    setCurrentIndex(-1);
    setStatus("idle");
  }, [clearTimer]);

  const currentLine =
    currentIndex >= 0 && currentIndex < lines.length
      ? lines[currentIndex]
      : null;

  return {
    status,
    currentIndex,
    currentLine,
    play,
    pause,
    restart,
    reset,
  };
}
