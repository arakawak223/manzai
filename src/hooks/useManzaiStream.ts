"use client";

import { useState, useCallback } from "react";
import { DialogueLine, ReactionState } from "@/lib/manzai-types";
import { DialogueParser } from "@/lib/parse-dialogue";

export function useManzaiStream() {
  const [lines, setLines] = useState<DialogueLine[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = useCallback(
    async (topic: string, reactions?: ReactionState) => {
      setLines([]);
      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch("/api/manzai", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ topic, reactions }),
        });

        if (!response.ok) {
          throw new Error(`API error: ${response.status}`);
        }

        const reader = response.body?.getReader();
        if (!reader) throw new Error("No response body");

        const decoder = new TextDecoder();
        const parser = new DialogueParser();
        let sseBuffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          sseBuffer += decoder.decode(value, { stream: true });
          const sseLines = sseBuffer.split("\n");

          // Keep the last (potentially incomplete) line in the buffer
          sseBuffer = sseLines.pop() ?? "";

          for (const sseLine of sseLines) {
            const trimmed = sseLine.trim();
            if (!trimmed) continue;
            if (!trimmed.startsWith("data: ")) continue;

            const data = trimmed.slice(6);
            if (data === "[DONE]") continue;

            try {
              const parsed = JSON.parse(data);
              if (parsed.error) {
                setError(parsed.error);
                continue;
              }
              if (parsed.text) {
                const newLines = parser.parse(parsed.text);
                if (newLines.length > 0) {
                  setLines((prev) => [...prev, ...newLines]);
                }
              }
            } catch {
              // skip malformed SSE
            }
          }
        }

        // Flush remaining buffer
        const remaining = parser.flush();
        if (remaining.length > 0) {
          setLines((prev) => [...prev, ...remaining]);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  return { lines, isLoading, error, generate };
}
