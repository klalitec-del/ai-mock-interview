import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { ConvexHttpClient } from "convex/browser";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";

const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { interviewId } = await req.json();
  const interview = await convex.query(api.interviews.getInterview, {
    id: interviewId as Id<"interviews">,
  });
  if (!interview) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const qa = interview.responses
    .map((r, i) => `Q${i + 1}: ${r.question}\nA${i + 1}: ${r.answer}`)
    .join("\n\n");

  const prompt = `You are an interview coach evaluating a ${interview.experienceLevel} ${interview.jobRole} candidate. Score each answer from 0 to 10 on relevance, clarity, structure and depth. Return ONLY JSON of the form:
{"overallScore": number (0-100), "summary": string, "questionFeedback": [{"question": string, "score": number, "strengths": [string], "improvements": [string]}]}

${qa}`;

  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "openrouter/auto",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.3,
      max_tokens: 2000,
    }),
  });
  if (!res.ok) return NextResponse.json({ error: "Evaluation failed" }, { status: 502 });

  const data = await res.json();
  const text: string = data.choices?.[0]?.message?.content ?? "";
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) return NextResponse.json({ error: "Could not parse feedback" }, { status: 502 });

  let fb;
  try {
    fb = JSON.parse(match[0]);
  } catch {
    return NextResponse.json({ error: "Invalid feedback format" }, { status: 502 });
  }

  await convex.mutation(api.feedback.saveFeedback, {
    interviewId: interviewId as Id<"interviews">,
    userId,
    overallScore: Number(fb.overallScore) || 0,
    summary: String(fb.summary ?? ""),
    questionFeedback: fb.questionFeedback ?? [],
  });

  return NextResponse.json({ success: true });
}
