"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const ROLES = [
  "Software Developer", "Data Analyst", "Accountant", "Marketing Executive",
  "Customer Service Representative", "Project Manager", "Human Resources Officer",
  "Sales Executive", "Banker", "Civil Engineer", "Electrical Engineer",
  "Teacher", "Nurse", "Graphic Designer", "Administrative Assistant",
];

export default function NewInterview() {
  const router = useRouter();
  const [jobRole, setJobRole] = useState(ROLES[0]);
  const [experienceLevel, setExperienceLevel] = useState("Entry level");
  const [interviewType, setInterviewType] = useState("Mixed");
  const [questionCount, setQuestionCount] = useState(5);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/generate-questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobRole, experienceLevel, interviewType, questionCount }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong");
      router.push(`/interview/${data.interviewId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setLoading(false);
    }
  }

  const field = "w-full border rounded-lg px-3 py-2 bg-white";

  return (
    <form onSubmit={submit} className="max-w-xl mx-auto bg-white border rounded-xl p-6 space-y-4">
      <h1 className="text-2xl font-bold">Set up your interview</h1>

      <label className="block">
        <span className="text-sm font-medium">Job role</span>
        <select className={field} value={jobRole} onChange={(e) => setJobRole(e.target.value)}>
          {ROLES.map((r) => <option key={r}>{r}</option>)}
        </select>
      </label>

      <label className="block">
        <span className="text-sm font-medium">Experience level</span>
        <select className={field} value={experienceLevel} onChange={(e) => setExperienceLevel(e.target.value)}>
          <option>Entry level</option>
          <option>Mid level</option>
          <option>Senior level</option>
        </select>
      </label>

      <label className="block">
        <span className="text-sm font-medium">Interview type</span>
        <select className={field} value={interviewType} onChange={(e) => setInterviewType(e.target.value)}>
          <option>Behavioural</option>
          <option>Technical</option>
          <option>Mixed</option>
        </select>
      </label>

      <label className="block">
        <span className="text-sm font-medium">Number of questions</span>
        <select className={field} value={questionCount} onChange={(e) => setQuestionCount(Number(e.target.value))}>
          <option value={5}>5</option>
          <option value={10}>10</option>
          <option value={15}>15</option>
        </select>
      </label>

      {error && <p className="text-red-600 text-sm">{error}</p>}

      <button
        type="submit"
        disabled={loading}
        className="w-full py-3 rounded-lg bg-blue-600 text-white disabled:opacity-60"
      >
        {loading ? "Generating questions..." : "Start interview"}
      </button>
    </form>
  );
}
