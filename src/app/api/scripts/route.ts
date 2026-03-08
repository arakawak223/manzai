import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "data");
const SCRIPTS_FILE = path.join(DATA_DIR, "scripts.json");
const MAX_SCRIPTS = 50;

interface SavedScript {
  id: string;
  scenarioId: string;
  scenarioTitle: string;
  scenarioEmoji: string;
  lines: unknown[];
  savedAt: string;
}

async function ensureDataDir() {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

async function readScripts(): Promise<SavedScript[]> {
  try {
    const raw = await fs.readFile(SCRIPTS_FILE, "utf-8");
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

async function writeScripts(scripts: SavedScript[]) {
  await ensureDataDir();
  await fs.writeFile(SCRIPTS_FILE, JSON.stringify(scripts, null, 2), "utf-8");
}

// GET: 全件取得
export async function GET() {
  const scripts = await readScripts();
  return NextResponse.json(scripts);
}

// POST: 保存
export async function POST(request: NextRequest) {
  const body = await request.json();

  const script: SavedScript = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    scenarioId: body.scenarioId ?? "",
    scenarioTitle: body.scenarioTitle ?? "",
    scenarioEmoji: body.scenarioEmoji ?? "",
    lines: body.lines ?? [],
    savedAt: new Date().toISOString(),
  };

  const scripts = await readScripts();
  scripts.unshift(script);
  if (scripts.length > MAX_SCRIPTS) scripts.length = MAX_SCRIPTS;
  await writeScripts(scripts);

  return NextResponse.json(script, { status: 201 });
}

// DELETE: 個別削除
export async function DELETE(request: NextRequest) {
  const { id } = await request.json();
  if (!id) {
    return NextResponse.json({ error: "id is required" }, { status: 400 });
  }

  const scripts = await readScripts();
  const filtered = scripts.filter((s) => s.id !== id);
  await writeScripts(filtered);

  return NextResponse.json({ ok: true });
}
