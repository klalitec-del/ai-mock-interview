"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { useQuery } from "convex/react";
import { Star } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";

export default function FeedbackPage() {
  const { id } = useParams<{ id: string }>();
  const feedback = useQuery(api.feedback.getFeedback, { interviewId: id as Id<"interviews"> });

  if (feedback === undefined) return <p>Loading...</p>;
  if (feedback === null) return <p>Feedback is not ready yet. Refresh in a moment.</p>;

  const stars = Math.round(feedback.overallScore / 20);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="bg-white border rounded-xl p-6 text-center space-y-2">
        <p className="text-sm text-gray-500">Overall score</p>
        <p className="text-5xl font-bold">{feedback.overallScore}/100</p>
        <div className="flex justify-center gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <Star key={n} size={22} className={n <= stars ? "fill-yellow-400 text-yellow-400" : "text-gray-300"} />
          ))}
        </div>
        <p className="text-gray-700 pt-2">{feedback.summary}</p>
      </div>

      {feedback.questionFeedback.map((q, i) => (
        <div key={i} className="bg-white border rounded-xl p-5 space-y-3">
          <div className="flex justify-between gap-4">
            <p className="font-semibold">{q.question}</p>
            <span className="font-bold text-blue-600 whitespace-nowrap">{q.score}/10</span>
          </div>
          <div>
            <p className="text-sm font-medium text-green-700">Strengths</p>
            <ul className="list-disc pl-5 text-sm text-gray-700">
              {q.strengths.map((s, j) => <li key={j}>{s}</li>)}
            </ul>
          </div>
          <div>
            <p className="text-sm font-medium text-orange-700">To improve</p>
            <ul className="list-disc pl-5 text-sm text-gray-700">
              {q.improvements.map((s, j) => <li key={j}>{s}</li>)}
            </ul>
          </div>
        </div>
      ))}

      <Link href="/dashboard" className="inline-block px-4 py-2 rounded-lg bg-blue-600 text-white">
        Back to dashboard
      </Link>
    </div>
  );
}
