import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const DID_URL = "https://api.d-id.com/talks";
const SOURCE_URL = "https://d-id-public-bucket.s3.amazonaws.com/alice.jpg";

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { text } = await req.json();
  const apiKey = process.env.DID_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "DID_API_KEY missing" }, { status: 500 });

  const headers = {
    Authorization: `Basic ${Buffer.from(apiKey + ":").toString("base64")}`,
    "Content-Type": "application/json",
  };

  const create = await fetch(DID_URL, {
    method: "POST",
    headers,
    body: JSON.stringify({
      source_url: SOURCE_URL,
      script: {
        type: "text",
        input: text,
        provider: { type: "microsoft", voice_id: "en-US-JennyNeural" },
      },
    }),
  });
  if (!create.ok) {
    const detail = await create.text();
    return NextResponse.json({ error: "D-ID create failed", detail }, { status: 502 });
  }
  const { id } = await create.json();

  for (let i = 0; i < 30; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    const poll = await fetch(`${DID_URL}/${id}`, { headers });
    if (!poll.ok) continue;
    const data = await poll.json();
    if (data.status === "done") return NextResponse.json({ videoUrl: data.result_url });
    if (data.status === "error" || data.status === "rejected") {
      return NextResponse.json({ error: "D-ID failed", detail: data }, { status: 502 });
    }
  }
  return NextResponse.json({ error: "Timed out waiting for video" }, { status: 504 });
}
