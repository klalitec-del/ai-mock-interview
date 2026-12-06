"use client";

import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";

export default function Dashboard() {
  const { user } = useUser();
  const interviews = useQuery(
    api.interviews.getUserInterviews,
    user ? { userId: user.id } : "skip"
  );

  const total = interviews?.length ?? 0;
  const completed = interviews?.filter((i) => i.status === "completed").length ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Welcome, {user?.firstName ?? "there"}</h1>
        <Link href="/interview/new" className="px-4 py-2 rounded-lg bg-blue-600 text-white">
          New Interview
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white rounded-xl p-5 border">
          <p className="text-sm text-gray-500">Total interviews</p>
          <p className="text-3xl font-bold">{total}</p>
        </div>
        <div className="bg-white rounded-xl p-5 border">
          <p className="text-sm text-gray-500">Completed</p>
          <p className="text-3xl font-bold">{completed}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border divide-y">
        {interviews === undefined && <p className="p-5 text-gray-500">Loading...</p>}
        {interviews?.length === 0 && (
          <p className="p-5 text-gray-500">No interviews yet. Start your first one.</p>
        )}
        {interviews?.map((i) => (
          <div key={i._id} className="p-5 flex items-center justify-between">
            <div>
              <p className="font-semibold">{i.jobRole}</p>
              <p className="text-sm text-gray-500">
                {i.experienceLevel} · {i.interviewType} · {new Date(i.createdAt).toLocaleDateString()}
              </p>
            </div>
            <Link
              href={i.status === "completed" ? `/feedback/${i._id}` : `/interview/${i._id}`}
              className="text-blue-600 font-medium"
            >
              {i.status === "completed" ? "View feedback" : "Continue"}
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
