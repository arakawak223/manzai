import { NextRequest, NextResponse } from "next/server";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { createHash } from "crypto";
import { join } from "path";

// Use Pro TTS model - separate quota from Flash (100/day each)
const GEMINI_TTS_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro-preview-tts:generateContent";

const VOICE_MAP: Record<string, string> = {
  boke: "Puck",
  tsukkomi: "Kore",
};

const CACHE_DIR = join(process.cwd(), "data", "tts-cache");

// Ensure cache directory exists
try {
  if (!existsSync(CACHE_DIR)) {
    mkdirSync(CACHE_DIR, { recursive: true });
  }
} catch {
  // ignore - will fall back to no cache
}

function cacheFilePath(key: string): string {
  const hash = createHash("sha256").update(key).digest("hex").slice(0, 16);
  return join(CACHE_DIR, `${hash}.wav`);
}

function pcmToWav(pcmBase64: string): Buffer {
  const pcm = Buffer.from(pcmBase64, "base64");
  const sampleRate = 24000;
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);
  const dataSize = pcm.length;
  const headerSize = 44;

  const wav = Buffer.alloc(headerSize + dataSize);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(36 + dataSize, 4);
  wav.write("WAVE", 8);
  wav.write("fmt ", 12);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(numChannels, 22);
  wav.writeUInt32LE(sampleRate, 24);
  wav.writeUInt32LE(byteRate, 28);
  wav.writeUInt16LE(blockAlign, 32);
  wav.writeUInt16LE(bitsPerSample, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(dataSize, 40);
  pcm.copy(wav, headerSize);
  return wav;
}

// Track 429 state to avoid hammering the API
let quotaExhaustedUntil = 0;

export async function POST(request: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "GEMINI_API_KEY が設定されていません" },
      { status: 500 }
    );
  }

  const { text, role } = (await request.json()) as {
    text: string;
    role: string;
  };
  if (!text || !role) {
    return NextResponse.json(
      { error: "text and role required" },
      { status: 400 }
    );
  }

  const voiceName = VOICE_MAP[role] || "Puck";
  const key = `${voiceName}:${text}`;

  // 1. Check persistent file cache
  const filePath = cacheFilePath(key);
  try {
    if (existsSync(filePath)) {
      const wav = readFileSync(filePath);
      return new Response(new Uint8Array(wav), {
        headers: {
          "Content-Type": "audio/wav",
          "Cache-Control": "public, max-age=86400",
        },
      });
    }
  } catch {
    // cache miss, continue
  }

  // 2. If we know quota is exhausted, fail fast
  if (Date.now() < quotaExhaustedUntil) {
    return NextResponse.json(
      { error: "quota_exhausted", retryAfter: Math.ceil((quotaExhaustedUntil - Date.now()) / 1000) },
      { status: 429 }
    );
  }

  // 3. Call Gemini TTS API
  try {
    const response = await fetch(`${GEMINI_TTS_URL}?key=${apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text }] }],
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      }),
    });

    if (response.status === 429 || response.status === 403) {
      // Mark quota as exhausted - don't retry, save quota
      const body = await response.text();
      // Parse retry delay if available
      const retryMatch = body.match(/retry in (\d+)h/i);
      const hoursLeft = retryMatch ? parseInt(retryMatch[1]) : 1;
      quotaExhaustedUntil = Date.now() + hoursLeft * 3600 * 1000;
      console.warn(
        `Gemini TTS quota exhausted, will skip API calls for ${hoursLeft}h`
      );
      return NextResponse.json(
        { error: "quota_exhausted", retryAfter: hoursLeft * 3600 },
        { status: 429 }
      );
    }

    if (!response.ok) {
      const errBody = await response.text();
      console.error("Gemini TTS error:", response.status, errBody);
      return NextResponse.json(
        { error: `TTS API error: ${response.status}` },
        { status: response.status }
      );
    }

    const data = await response.json();
    const audioBase64 =
      data?.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!audioBase64) {
      console.error(
        "No audio in response:",
        JSON.stringify(data).slice(0, 300)
      );
      return NextResponse.json(
        { error: "No audio data" },
        { status: 500 }
      );
    }

    const wav = pcmToWav(audioBase64);

    // Save to persistent cache
    try {
      writeFileSync(filePath, wav);
    } catch {
      // cache write failed, non-fatal
    }

    return new Response(new Uint8Array(wav), {
      headers: {
        "Content-Type": "audio/wav",
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch (error) {
    console.error("TTS fetch error:", error);
    return NextResponse.json(
      { error: "TTS request failed" },
      { status: 500 }
    );
  }
}
