import { NextRequest, NextResponse } from "next/server";

const GEMINI_TTS_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent";

const VOICE_MAP: Record<string, string> = {
  boke: "Puck",
  tsukkomi: "Kore",
};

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

// In-memory cache
const audioCache = new Map<string, Buffer>();
const MAX_CACHE = 200;

export async function POST(request: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "GEMINI_API_KEY が設定されていません" },
      { status: 500 }
    );
  }

  const { text, role } = (await request.json()) as { text: string; role: string };
  if (!text || !role) {
    return NextResponse.json({ error: "text and role required" }, { status: 400 });
  }

  const voiceName = VOICE_MAP[role] || "Puck";
  const cacheKey = `${voiceName}:${text}`;

  // Check cache
  const cached = audioCache.get(cacheKey);
  if (cached) {
    return new Response(new Uint8Array(cached), {
      headers: {
        "Content-Type": "audio/wav",
        "Cache-Control": "public, max-age=3600",
      },
    });
  }

  // Single attempt with one retry on 429
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(`${GEMINI_TTS_URL}?key=${apiKey}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            { parts: [{ text: `Say in Japanese: ${text}` }] },
          ],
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

      if (response.status === 429) {
        if (attempt === 0) {
          console.warn("TTS 429, retrying in 5s...");
          await new Promise((r) => setTimeout(r, 5000));
          continue;
        }
        return NextResponse.json(
          { error: "rate_limited", retryAfter: 10 },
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
      const audioBase64 = data?.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!audioBase64) {
        console.error("No audio in response:", JSON.stringify(data).slice(0, 300));
        return NextResponse.json({ error: "No audio data" }, { status: 500 });
      }

      const wav = pcmToWav(audioBase64);

      // Cache
      if (audioCache.size >= MAX_CACHE) {
        const firstKey = audioCache.keys().next().value;
        if (firstKey) audioCache.delete(firstKey);
      }
      audioCache.set(cacheKey, wav);

      return new Response(new Uint8Array(wav), {
        headers: {
          "Content-Type": "audio/wav",
          "Cache-Control": "public, max-age=3600",
        },
      });
    } catch (error) {
      console.error("TTS fetch error:", error);
      return NextResponse.json({ error: "TTS request failed" }, { status: 500 });
    }
  }

  return NextResponse.json({ error: "TTS failed" }, { status: 500 });
}
