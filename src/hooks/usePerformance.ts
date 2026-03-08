"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { DialogueLine, PerformanceStatus } from "@/lib/manzai-types";

const PAUSE_AFTER_MS: Record<string, number> = {
  fast: 300,
  normal: 800,
  slow: 1500,
  pause: 2000,
};

function getPostSpeechPause(line: DialogueLine): number {
  return PAUSE_AFTER_MS[line.timing] ?? 800;
}

// Fallback duration when TTS is disabled
function getFallbackDuration(line: DialogueLine): number {
  const base: Record<string, number> = {
    fast: 1500,
    normal: 3000,
    slow: 4500,
    pause: 2000,
  };
  const baseDuration = base[line.timing] ?? 3000;
  const textFactor = Math.max(1, line.text.length * 80);
  return Math.max(baseDuration, textFactor);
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
  const cancelRef = useRef(false);
  const speakFnRef = useRef(speakFn);
  speakFnRef.current = speakFn;
  const prefetchFnRef = useRef(prefetchFn);
  prefetchFnRef.current = prefetchFn;

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    cancelRef.current = true;
  }, []);

  // Auto-start when lines arrive
  useEffect(() => {
    if (lines.length > 0 && status === "idle") {
      setStatus("performing");
      setCurrentIndex(0);
    }
  }, [lines.length, status]);

  // Play current line
  useEffect(() => {
    if (status !== "performing") return;
    if (currentIndex < 0) return;

    if (currentIndex >= lines.length) {
      if (isStreamDone) {
        setStatus("finished");
      }
      return;
    }

    cancelRef.current = false;
    const line = lines[currentIndex];

    const playLine = async () => {
      // Prefetch upcoming lines' audio
      if (prefetchFnRef.current) {
        prefetchFnRef.current(lines, currentIndex);
      }

      // Try TTS first
      if (speakFnRef.current) {
        await speakFnRef.current(line);
        if (cancelRef.current) return;
        // Short pause after speech before next line
        const pause = getPostSpeechPause(line);
        await new Promise<void>((resolve) => {
          timerRef.current = setTimeout(resolve, pause);
        });
      } else {
        // No TTS - use text-based timing
        const duration = getFallbackDuration(line);
        await new Promise<void>((resolve) => {
          timerRef.current = setTimeout(resolve, duration);
        });
      }

      if (cancelRef.current) return;
      setCurrentIndex((prev) => prev + 1);
    };

    playLine();

    return () => {
      cancelRef.current = true;
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [status, currentIndex, lines, isStreamDone]);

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
