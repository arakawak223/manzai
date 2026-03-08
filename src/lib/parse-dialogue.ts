import { DialogueLine } from "./manzai-types";

const VALID_ROLES = new Set(["boke", "tsukkomi"]);
const VALID_EXPRESSIONS = new Set([
  "neutral", "happy", "surprised", "angry", "confused", "smug", "embarrassed",
]);
const VALID_GESTURES = new Set(["none", "point", "wave", "slap", "bow", "shrug"]);
const VALID_TIMINGS = new Set(["normal", "fast", "slow", "pause"]);

function isValidDialogueLine(obj: unknown): obj is DialogueLine {
  if (typeof obj !== "object" || obj === null) return false;
  const o = obj as Record<string, unknown>;
  return (
    typeof o.role === "string" &&
    VALID_ROLES.has(o.role) &&
    typeof o.text === "string" &&
    o.text.length > 0 &&
    typeof o.expression === "string" &&
    VALID_EXPRESSIONS.has(o.expression) &&
    typeof o.gesture === "string" &&
    VALID_GESTURES.has(o.gesture) &&
    typeof o.timing === "string" &&
    VALID_TIMINGS.has(o.timing)
  );
}

export class DialogueParser {
  private buffer = "";

  parse(chunk: string): DialogueLine[] {
    this.buffer += chunk;
    const results: DialogueLine[] = [];
    const lines = this.buffer.split("\n");

    // Keep the last incomplete line in the buffer
    this.buffer = lines.pop() ?? "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;

      try {
        const parsed = JSON.parse(trimmed);
        if (isValidDialogueLine(parsed)) {
          results.push(parsed);
        }
      } catch {
        // Skip malformed lines
      }
    }

    return results;
  }

  flush(): DialogueLine[] {
    if (!this.buffer.trim()) return [];
    try {
      const parsed = JSON.parse(this.buffer.trim());
      this.buffer = "";
      if (isValidDialogueLine(parsed)) {
        return [parsed];
      }
    } catch {
      // ignore
    }
    this.buffer = "";
    return [];
  }
}
