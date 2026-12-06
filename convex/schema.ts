import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    clerkId: v.string(),
    email: v.string(),
    name: v.string(),
    imageUrl: v.optional(v.string()),
  }).index("by_clerk_id", ["clerkId"]),

  interviews: defineTable({
    userId: v.string(),
    jobRole: v.string(),
    experienceLevel: v.string(),
    interviewType: v.string(),
    questionCount: v.number(),
    questions: v.array(v.string()),
    responses: v.array(
      v.object({ questionIndex: v.number(), question: v.string(), answer: v.string() })
    ),
    status: v.string(),
    createdAt: v.number(),
  }).index("by_user", ["userId"]),

  feedback: defineTable({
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
    createdAt: v.number(),
  }).index("by_interview", ["interviewId"]),
});