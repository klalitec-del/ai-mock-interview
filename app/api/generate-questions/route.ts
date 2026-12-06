import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { ConvexHttpClient } from "convex/browser";
import { api } from "@/convex/_generated/api";

const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { jobRole, experienceLevel, interviewType, questionCount } = await req.json();

  const prompt = `You are an experienced interviewer in Nigeria. Generate exactly ${questionCount} ${interviewType} interview questions for a ${experienceLevel} ${jobRole} candidate. Return ONLY a JSON array of strings, with no extra text.`;

  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "openrouter/auto",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
      max_tokens: 1000,
    }),
  });

  if (!res.ok) {
    return NextResponse.json({ error: "Question generation failed" }, { status: 502 });
  }

  const data = await res.json();
  const text: string = data.choices?.[0]?.message?.content ?? "";
  const match = text.match(/\[[\s\S]*\]/);
  if (!match) return NextResponse.json({ error: "Could not parse questions" }, { status: 502 });

  let questions: string[];
  try {
    questions = JSON.parse(match[0]);
  } catch {
    return NextResponse.json({ error: "Invalid questions format" }, { status: 502 });
  }

  const interviewId = await convex.mutation(api.interviews.createInterview, {
    userId,
    jobRole,
    experienceLevel,
    interviewType,
    questionCount: Number(questionCount),
    questions,
  });

  return NextResponse.json({ interviewId });
}