import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const saveFeedback = mutation({
  args: {
    interviewId: v.id("interviews"),
    userId: v.string(),
    overallScore: v.number(),
    summary: v.string(),
    questionFeedback: v.array(
      v.object({
        question: v.string(),
        score: v.number(),
        strengths: v.array(v.string()),
        improvements: v.array(v.string()),
      })
    ),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("feedback")
      .withIndex("by_interview", (q) => q.eq("interviewId", args.interviewId))
      .first();
    if (existing) return existing._id;
    return await ctx.db.insert("feedback", { ...args, createdAt: Date.now() });
  },
});

export const getFeedback = query({
  args: { interviewId: v.id("interviews") },
  handler: async (ctx, { interviewId }) =>
    ctx.db
      .query("feedback")
      .withIndex("by_interview", (q) => q.eq("interviewId", interviewId))
      .first(),
});
