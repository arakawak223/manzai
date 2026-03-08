import { DialogueLine } from "./manzai-types";

export interface SavedScript {
  id: string;
  scenarioId: string;
  scenarioTitle: string;
  scenarioEmoji: string;
  lines: DialogueLine[];
  savedAt: string;
}

// --- Server API ---

export async function getSavedScripts(): Promise<SavedScript[]> {
  try {
    const res = await fetch("/api/scripts");
    if (!res.ok) return [];
    return await res.json();
  } catch {
    return [];
  }
}

export async function saveScript(
  script: Omit<SavedScript, "id" | "savedAt">
): Promise<SavedScript | null> {
  try {
    const res = await fetch("/api/scripts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(script),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function deleteScript(id: string): Promise<void> {
  try {
    await fetch("/api/scripts", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
  } catch {
    // ignore
  }
}

// --- Download / Import ---

export function downloadScript(script: SavedScript) {
  const json = JSON.stringify(script, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `manzai-${script.scenarioTitle}-${script.id}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadAllScripts(scripts: SavedScript[]) {
  const json = JSON.stringify(scripts, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `manzai-all-scripts-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function importScripts(file: File): Promise<number> {
  const text = await file.text();
  const parsed = JSON.parse(text);

  // Single script or array
  const items: SavedScript[] = Array.isArray(parsed) ? parsed : [parsed];
  let count = 0;

  for (const item of items) {
    if (item.lines && Array.isArray(item.lines) && item.lines.length > 0) {
      await saveScript({
        scenarioId: item.scenarioId ?? "imported",
        scenarioTitle: item.scenarioTitle ?? "インポート",
        scenarioEmoji: item.scenarioEmoji ?? "📄",
        lines: item.lines,
      });
      count++;
    }
  }

  return count;
}
