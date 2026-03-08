import { NextRequest } from "next/server";
import client from "@/lib/anthropic";
import { MANZAI_SYSTEM_PROMPT, buildUserPrompt } from "@/lib/prompts";
import { ReactionState } from "@/lib/manzai-types";

export async function POST(request: NextRequest) {
  const { topic, reactions } = (await request.json()) as {
    topic: string;
    reactions?: ReactionState;
  };

  if (!topic) {
    return new Response(JSON.stringify({ error: "Topic is required" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return new Response(
      JSON.stringify({ error: "ANTHROPIC_API_KEY が設定されていません" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;

      const safeEnqueue = (data: string) => {
        if (!closed) {
          controller.enqueue(encoder.encode(data));
        }
      };

      const safeClose = () => {
        if (!closed) {
          closed = true;
          controller.close();
        }
      };

      try {
        const messageStream = client.messages.stream({
          model: "claude-sonnet-4-20250514",
          max_tokens: 4096,
          system: MANZAI_SYSTEM_PROMPT,
          messages: [
            { role: "user", content: buildUserPrompt(topic, reactions) },
          ],
        });

        messageStream.on("text", (text) => {
          safeEnqueue(`data: ${JSON.stringify({ text })}\n\n`);
        });

        messageStream.on("end", () => {
          safeEnqueue("data: [DONE]\n\n");
          safeClose();
        });

        messageStream.on("error", (error) => {
          console.error("Stream error:", error);
          const msg =
            error instanceof Error && "status" in error && (error as { status: number }).status === 401
              ? "APIキーが無効です。.env.local の ANTHROPIC_API_KEY を確認してください"
              : "漫才の生成に失敗しました";
          safeEnqueue(`data: ${JSON.stringify({ error: msg })}\n\n`);
          safeClose();
        });
      } catch (error) {
        console.error("API error:", error);
        safeEnqueue(
          `data: ${JSON.stringify({ error: "API接続に失敗しました" })}\n\n`
        );
        safeClose();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
