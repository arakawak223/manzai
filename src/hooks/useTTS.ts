"use client";

import { useRef, useCallback, useState } from "react";
import { DialogueLine } from "@/lib/manzai-types";

const PREFETCH_AHEAD = 3;

export function useTTS() {
  const [enabled, setEnabled] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const cacheRef = useRef<Map<string, string>>(new Map());
  const fetchingRef = useRef<Map<string, Promise<string | null>>>(new Map());
  const abortRef = useRef<AbortController | null>(null);

  const cacheKey = (line: DialogueLine) => `${line.role}:${line.text}`;

  const fetchAudio = useCallback(
    (line: DialogueLine, signal?: AbortSignal): Promise<string | null> => {
      const key = cacheKey(line);

      // Already cached
      const cached = cacheRef.current.get(key);
      if (cached) return Promise.resolve(cached);

      // Already fetching - return existing promise
      const existing = fetchingRef.current.get(key);
      if (existing) return existing;

      const promise = (async () => {
        try {
          const response = await fetch("/api/tts", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: line.text, role: line.role }),
            signal,
          });

          if (!response.ok) {
            console.warn("TTS failed:", response.status);
            return null;
          }

          const blob = await response.blob();
          if (blob.size < 100) {
            console.warn("TTS returned tiny response, likely error");
            return null;
          }

          const url = URL.createObjectURL(blob);
          cacheRef.current.set(key, url);
          return url;
        } catch (err) {
          if (err instanceof DOMException && err.name === "AbortError") return null;
          console.warn("TTS fetch error:", err);
          return null;
        } finally {
          fetchingRef.current.delete(key);
        }
      })();

      fetchingRef.current.set(key, promise);
      return promise;
    },
    []
  );

  const prefetch = useCallback(
    (lines: DialogueLine[], currentIndex: number) => {
      const end = Math.min(currentIndex + PREFETCH_AHEAD + 1, lines.length);
      for (let i = currentIndex + 1; i < end; i++) {
        const key = cacheKey(lines[i]);
        if (!cacheRef.current.has(key) && !fetchingRef.current.has(key)) {
          fetchAudio(lines[i]); // fire-and-forget
        }
      }
    },
    [fetchAudio]
  );

  const stop = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setIsPlaying(false);
  }, []);

  const speak = useCallback(
    async (line: DialogueLine): Promise<void> => {
      if (!enabled) return;

      stop();

      abortRef.current = new AbortController();
      const audioUrl = await fetchAudio(line, abortRef.current.signal);
      abortRef.current = null;

      if (!audioUrl) return;

      return new Promise<void>((resolve) => {
        const audio = new Audio(audioUrl);
        audioRef.current = audio;
        setIsPlaying(true);

        audio.onended = () => {
          setIsPlaying(false);
          audioRef.current = null;
          resolve();
        };

        audio.onerror = (e) => {
          console.warn("Audio playback error:", e);
          setIsPlaying(false);
          audioRef.current = null;
          resolve();
        };

        audio.play().catch((err) => {
          console.warn("Audio play() rejected:", err);
          setIsPlaying(false);
          audioRef.current = null;
          resolve();
        });
      });
    },
    [enabled, stop, fetchAudio]
  );

  const toggle = useCallback(() => {
    setEnabled((prev) => {
      if (prev) stop();
      return !prev;
    });
  }, [stop]);

  return { enabled, isPlaying, speak, stop, toggle, prefetch };
}
