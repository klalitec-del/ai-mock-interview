import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { elevenlabs } from "@/lib/elevenlabs";

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { text } = await req.json();
  try {
    const stream = await elevenlabs.textToSpeech.convert("21m00Tcm4TlvDq8ikWAM", {
      text,
      model_id: "eleven_multilingual_v2",
    });
    const chunks: Buffer[] = [];
    for await (const chunk of stream) chunks.push(Buffer.from(chunk));
    return new Response(Buffer.concat(chunks), {
      headers: { "Content-Type": "audio/mpeg" },
    });
  } catch (err) {
    console.error("ElevenLabs error:", err);
    const e = err as { statusCode?: number; message?: string; body?: unknown };
    return NextResponse.json(
      {
        error: "Text to speech failed",
        upstreamStatus: e.statusCode,
        detail: e.body ? JSON.stringify(e.body) : e.message,
        keyPresent: Boolean(process.env.ELEVENLABS_API_KEY),
      },
      { status: 502 }
    );
  }
}
