"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Question = { prompt: string; options: string[] };

export function QuizForm({ lessonId, questions }: { lessonId: string; questions: Question[] }) {
  const router = useRouter();
  const [answers, setAnswers] = useState<number[]>(Array(questions.length).fill(-1));
  const [result, setResult] = useState<{ score: number; max: number } | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (answers.some((answer) => answer < 0)) { setError("Answer every question before submitting."); return; }
    setPending(true);
    setError("");
    try {
      const { data, error: attemptError } = await createClient().rpc("submit_language_quiz", {
        p_lesson_id: lessonId,
        p_answers: answers,
      });
      if (attemptError) {
        setError("Unable to save this quiz attempt. Please try again.");
      } else if (
        data &&
        typeof data.score === "number" &&
        typeof data.max_score === "number"
      ) {
        setResult({ score: data.score, max: data.max_score });
        router.refresh();
      } else {
        setError("The quiz result could not be verified. Please try again.");
      }
    } catch {
      setError("Unable to save this quiz attempt. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-5">
      {questions.map((question, questionIndex) => (
        <fieldset key={question.prompt} className="rounded-2xl border border-slate-200 p-5">
          <legend className="px-1 font-semibold">{questionIndex + 1}. {question.prompt}</legend>
          <div className="mt-3 space-y-2">
            {question.options.map((option, optionIndex) => (
              <label key={option} className="flex cursor-pointer items-start gap-3 rounded-lg p-2 hover:bg-[#F5F7FA]">
                <input type="radio" name={`question-${questionIndex}`} checked={answers[questionIndex] === optionIndex} onChange={() => setAnswers((current) => current.map((answer, index) => index === questionIndex ? optionIndex : answer))} className="mt-1 accent-[#087F72]" />
                <span className="leading-6">{option}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {result && <p role="status" className="rounded-xl bg-[#E5F5F1] p-4 font-semibold text-[#087F72]">Score: {result.score} of {result.max}</p>}
      <button type="submit" disabled={pending} className="rounded-lg bg-[#087F72] px-5 py-3 font-semibold text-white disabled:opacity-60">{pending ? "Saving..." : "Submit quiz"}</button>
    </form>
  );
}
