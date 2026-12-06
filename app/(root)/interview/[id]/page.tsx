"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { Mic, MicOff } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import AvatarDisplay from "@/components/AvatarDisplay";

/* eslint-disable @typescript-eslint/no-explicit-any */

export default function InterviewPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const interviewId = id as Id<"interviews">;
  const interview = useQuery(api.interviews.getInterview, { id: interviewId });
  const saveResponse = useMutation(api.interviews.saveResponse);
  const updateStatus = useMutation(api.interviews.updateStatus);

  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [canAnswer, setCanAnswer] = useState(false);
  const [listening, setListening] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    setCanAnswer(false);
    setAnswer("");
  }, [index]);

  if (interview === undefined) return <p>Loading...</p>;
  if (interview === null) return <p>Interview not found.</p>;

  const total = interview.questions.length;
  const question = interview.questions[index];

  function toggleMic() {
    const SR = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    if (!SR) {
      alert("Voice input is not supported in this browser. Please type your answer.");
      return;
    }
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "en-US";
    const base = answer;
    rec.onresult = (e: any) => {
      let text = "";
      for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript;
      setAnswer((base + " " + text).trim());
    };
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    rec.start();
    setListening(true);
  }

  async function next() {
    if (!answer.trim()) return;
    recognitionRef.current?.stop();
    setListening(false);
    setSubmitting(true);
    await saveResponse({ id: interviewId, questionIndex: index, question, answer: answer.trim() });

    if (index + 1 < total) {
      setIndex(index + 1);
      setSubmitting(false);
      return;
    }
    await updateStatus({ id: interviewId, status: "completed" });
    await fetch("/api/evaluate-responses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ interviewId }),
    });
    router.push(`/feedback/${interviewId}`);
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <p className="text-sm text-gray-500">
        Question {index + 1} of {total} · {interview.jobRole}
      </p>
      <AvatarDisplay text={question} onSpeakComplete={() => setCanAnswer(true)} />
      <div className="bg-white border rounded-xl p-4">
        <p className="font-medium">{question}</p>
      </div>
      <textarea
        value={answer}
        onChange={(e) => setAnswer(e.target.value)}
        disabled={!canAnswer}
        placeholder={canAnswer ? "Speak or type your answer..." : "Listen to the question first..."}
        className="w-full h-36 border rounded-xl p-3 bg-white disabled:bg-gray-100"
      />
      <div className="flex gap-3">
        <button
          onClick={toggleMic}
          disabled={!canAnswer}
          className="px-4 py-2 rounded-lg border flex items-center gap-2 disabled:opacity-50"
        >
          {listening ? <MicOff size={18} /> : <Mic size={18} />}
          {listening ? "Stop" : "Speak"}
        </button>
        <button
          onClick={next}
          disabled={!canAnswer || !answer.trim() || submitting}
          className="flex-1 py-2 rounded-lg bg-blue-600 text-white disabled:opacity-50"
        >
          {submitting ? "Saving..." : index + 1 === total ? "Finish interview" : "Next question"}
        </button>
      </div>
    </div>
  );
}
