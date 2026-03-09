"use client";

import { useRef, useCallback, useState, useEffect } from "react";
import { DialogueLine } from "@/lib/manzai-types";

type TTSBackend = "gemini" | "browser" | "none";

// Prefetch only 1 line ahead to conserve Gemini API quota (100/day limit)
const PREFETCH_AHEAD = 1;

// Voice settings for Web Speech API
const BROWSER_VOICE_RATE: Record<string, number> = {
  boke: 1.15,
  tsukkomi: 1.05,
};
const BROWSER_VOICE_PITCH: Record<string, number> = {
  boke: 1.3,
  tsukkomi: 0.9,
};

/**
 * Speak a line using the browser's built-in speechSynthesis API.
 * Returns a Promise that resolves when the utterance finishes.
 */
function speakWithBrowser(
  line: DialogueLine,
  onStart: () => void,
  onEnd: () => void
): { promise: Promise<void>; cancel: () => void } {
  const synth = window.speechSynthesis;
  const utter = new SpeechSynthesisUtterance(line.text);
  utter.lang = "ja-JP";
  utter.rate = BROWSER_VOICE_RATE[line.role] ?? 1.0;
  utter.pitch = BROWSER_VOICE_PITCH[line.role] ?? 1.0;

  // Try to pick a Japanese voice
  const voices = synth.getVoices();
  const jaVoice = voices.find((v) => v.lang.startsWith("ja"));
  if (jaVoice) utter.voice = jaVoice;

  let settled = false;
  const promise = new Promise<void>((resolve) => {
    const done = () => {
      if (settled) return;
      settled = true;
      onEnd();
      resolve();
    };
    utter.onstart = () => onStart();
    utter.onend = done;
    utter.onerror = done;
    synth.speak(utter);
  });

  const cancel = () => {
    if (!settled) {
      settled = true;
      synth.cancel();
      onEnd();
    }
  };

  return { promise, cancel };
}

export function useTTS() {
  const [enabled, setEnabled] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [backend, setBackend] = useState<TTSBackend>("gemini");

  // Gemini audio refs
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const resolveRef = useRef<(() => void) | null>(null);
  const cacheRef = useRef<Map<string, string>>(new Map());
  const fetchingRef = useRef<Map<string, Promise<string | null>>>(new Map());
  const abortRef = useRef<AbortController | null>(null);

  // Browser TTS cancel handle
  const browserCancelRef = useRef<(() => void) | null>(null);

  // Track consecutive Gemini failures to auto-switch
  const geminiFailCount = useRef(0);
  const GEMINI_FAIL_THRESHOLD = 2;

  const cacheKey = (line: DialogueLine) => `${line.role}:${line.text}`;

  // Probe browser speechSynthesis availability
  const hasBrowserTTS = useRef(false);
  useEffect(() => {
    hasBrowserTTS.current =
      typeof window !== "undefined" && "speechSynthesis" in window;
  }, []);

  const fetchGeminiAudio = useCallback(
    (line: DialogueLine, signal?: AbortSignal): Promise<string | null> => {
      const key = cacheKey(line);

      const cached = cacheRef.current.get(key);
      if (cached) return Promise.resolve(cached);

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
            console.warn("Gemini TTS failed:", response.status);
            return null;
          }

          const blob = await response.blob();
          if (blob.size < 100) {
            console.warn("Gemini TTS returned tiny response");
            return null;
          }

          const url = URL.createObjectURL(blob);
          cacheRef.current.set(key, url);
          return url;
        } catch (err) {
          if (err instanceof DOMException && err.name === "AbortError")
            return null;
          console.warn("Gemini TTS fetch error:", err);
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
      if (backend !== "gemini") return;
      const end = Math.min(currentIndex + PREFETCH_AHEAD + 1, lines.length);
      for (let i = currentIndex + 1; i < end; i++) {
        const key = cacheKey(lines[i]);
        if (!cacheRef.current.has(key) && !fetchingRef.current.has(key)) {
          fetchGeminiAudio(lines[i]);
        }
      }
    },
    [fetchGeminiAudio, backend]
  );

  const stop = useCallback(() => {
    // Resolve any pending Gemini speak promise
    if (resolveRef.current) {
      resolveRef.current();
      resolveRef.current = null;
    }
    // Stop Gemini audio
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    // Stop browser TTS
    if (browserCancelRef.current) {
      browserCancelRef.current();
      browserCancelRef.current = null;
    }
    setIsPlaying(false);
  }, []);

  const speak = useCallback(
    async (line: DialogueLine): Promise<void> => {
      if (!enabled) return;
      stop();

      const currentBackend = backend;

      // --- Gemini backend ---
      if (currentBackend === "gemini") {
        abortRef.current = new AbortController();
        const audioUrl = await fetchGeminiAudio(
          line,
          abortRef.current.signal
        );
        abortRef.current = null;

        if (audioUrl) {
          // Gemini succeeded - reset fail count
          geminiFailCount.current = 0;

          return new Promise<void>((resolve) => {
            resolveRef.current = resolve;
            const done = () => {
              if (resolveRef.current === resolve) {
                resolveRef.current = null;
              }
              setIsPlaying(false);
              audioRef.current = null;
              resolve();
            };

            const audio = new Audio(audioUrl);
            audioRef.current = audio;
            setIsPlaying(true);
            audio.onended = done;
            audio.onerror = () => {
              console.warn("Gemini audio playback error");
              done();
            };
            audio.play().catch((err) => {
              console.warn("Gemini audio play() rejected:", err);
              done();
            });
          });
        }

        // Gemini failed - count and maybe switch
        geminiFailCount.current++;
        if (
          geminiFailCount.current >= GEMINI_FAIL_THRESHOLD &&
          hasBrowserTTS.current
        ) {
          console.warn(
            `Gemini TTS failed ${geminiFailCount.current} times, switching to browser TTS`
          );
          setBackend("browser");
          // Fall through to browser TTS for this line
        } else if (!hasBrowserTTS.current) {
          return; // No fallback available
        } else {
          // Under threshold but Gemini failed - use browser for this line only
        }
      }

      // --- Browser TTS fallback ---
      if (!hasBrowserTTS.current) return;

      const { promise, cancel } = speakWithBrowser(
        line,
        () => setIsPlaying(true),
        () => setIsPlaying(false)
      );
      browserCancelRef.current = cancel;
      await promise;
      browserCancelRef.current = null;
    },
    [enabled, backend, stop, fetchGeminiAudio]
  );

  const toggle = useCallback(() => {
    setEnabled((prev) => {
      if (prev) stop();
      return !prev;
    });
  }, [stop]);

  return { enabled, isPlaying, backend, speak, stop, toggle, prefetch };
}
