import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const createInterview = mutation({
  args: {
    userId: v.string(),
    jobRole: v.string(),
    experienceLevel: v.string(),
    interviewType: v.string(),
    questionCount: v.number(),
    questions: v.array(v.string()),
  },
  handler: async (ctx, args) =>
    ctx.db.insert("interviews", {
      ...args,
      responses: [],
      status: "in_progress",
      createdAt: Date.now(),
    }),
});

export const getInterview = query({
  args: { id: v.id("interviews") },
  handler: async (ctx, { id }) => ctx.db.get(id),
});

export const getUserInterviews = query({
  args: { userId: v.string() },
  handler: async (ctx, { userId }) =>
    ctx.db
      .query("interviews")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .collect(),
});

export const saveResponse = mutation({
  args: {
    id: v.id("interviews"),
    questionIndex: v.number(),
    question: v.string(),
    answer: v.string(),
  },
  handler: async (ctx, { id, questionIndex, question, answer }) => {
    const interview = await ctx.db.get(id);
    if (!interview) throw new Error("Interview not found");
    const responses = interview.responses.filter((r) => r.questionIndex !== questionIndex);
    responses.push({ questionIndex, question, answer });
    responses.sort((a, b) => a.questionIndex - b.questionIndex);
    await ctx.db.patch(id, { responses });
  },
});

export const updateStatus = mutation({
  args: { id: v.id("interviews"), status: v.string() },
  handler: async (ctx, { id, status }) => ctx.db.patch(id, { status }),
});