"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { AssessmentQuestion } from "@/lib/assessment/types";

type ReviewItem = {
  question_id: string;
  position: number;
  prompt: string;
  options: string[];
  selected_option: number;
  correct_option: number;
  explanation: string;
};

export function AssessmentPlayer({ assessmentId, questions, timeLimitSeconds }: { assessmentId: string; questions: AssessmentQuestion[]; timeLimitSeconds: number }) {
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [remaining, setRemaining] = useState(timeLimitSeconds);
  const [started, setStarted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ score: number; max_score: number } | null>(null);
  const [review, setReview] = useState<ReviewItem[]>([]);

  useEffect(() => {
    if (!started || remaining <= 0 || result) return;
    const timer = window.setInterval(() => setRemaining((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [started, remaining, result]);

  useEffect(() => {
    if (started && remaining === 0 && !submitting && !result) void submit(true);
  });

  const unanswered = useMemo(() => questions.filter((question) => answers[question.id] === undefined).length, [answers, questions]);
  const timeLabel = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}`;

  async function start() {
    setError("");
    const supabase = createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) { setError("Log in before starting an assessment."); return; }
    const { data, error: startError } = await supabase.rpc("start_assessment", { p_assessment_id: assessmentId });
    if (startError) { setError("Unable to start the assessment."); return; }
    setAttemptId(String(data));
    setStarted(true);
  }

  async function submit(expired = false) {
    if (!attemptId) return;
    if (!expired && unanswered > 0) { setError(`Answer ${unanswered} remaining question${unanswered === 1 ? "" : "s"} before submitting.`); return; }
    setSubmitting(true);
    setError("");
    const supabase = createClient();
    const payload = questions.map((question) => ({
      question_id: question.id,
      selected_option: answers[question.id] ?? -1,
    }));
    const { data, error: submitError } = await supabase.rpc("submit_assessment", {
      p_assessment_id: assessmentId,
      p_attempt_id: attemptId,
      p_answers: payload,
    });
    if (submitError) {
      setError(submitError.message || "Unable to submit the assessment.");
      setSubmitting(false);
      return;
    }
    const submitted = data as { score: number; max_score: number };
    setResult(submitted);
    const { data: reviewData, error: reviewError } = await supabase.rpc("get_assessment_review", { p_attempt_id: attemptId });
    if (reviewError) setError("Your score was saved, but answer review could not be loaded.");
    else setReview(Array.isArray(reviewData) ? reviewData as ReviewItem[] : []);
    setSubmitting(false);
  }

  if (!started) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
        <p className="font-semibold text-[#087F72]">Ready to begin?</p>
        <p className="mt-3 leading-7 text-slate-600">The timer starts when you begin. Your server-validated score will be saved to your account.</p>
        {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
        <button type="button" onClick={start} className="mt-5 rounded-lg bg-[#087F72] px-5 py-3 font-semibold text-white">Start assessment</button>
      </div>
    );
  }

  if (result) {
    return (
      <div className="space-y-6">
        <section role="status" className="rounded-3xl bg-[#102A43] p-6 text-white sm:p-8">
          <p className="text-sm font-semibold uppercase tracking-widest text-[#B9E6DC]">Assessment result</p>
          <h2 className="mt-3 text-4xl font-extrabold">{result.score} / {result.max_score}</h2>
          <p className="mt-3 text-slate-200">Your submitted score and answer review are saved in your learner history.</p>
        </section>
        {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
        <section aria-labelledby="review-heading" className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
          <h2 id="review-heading" className="text-2xl font-bold">Answer review</h2>
          {review.length === 0 ? <p className="mt-4 text-slate-600">No answer review is available.</p> : (
            <div className="mt-5 space-y-4">
              {review.map((item) => {
                const correct = item.selected_option === item.correct_option;
                return (
                  <article key={item.question_id} className={`rounded-2xl border p-5 ${correct ? "border-[#087F72]/30 bg-[#E5F5F1]/40" : "border-red-200 bg-red-50/40"}`}>
                    <p className="font-semibold">{item.position}. {item.prompt}</p>
                    <p className="mt-3 text-sm leading-6 text-slate-700">Your answer: <strong>{item.options[item.selected_option] ?? "Not answered"}</strong></p>
                    <p className="mt-1 text-sm leading-6 text-slate-700">Correct answer: <strong>{item.options[item.correct_option]}</strong></p>
                    {item.explanation && <p className="mt-3 border-t border-slate-200 pt-3 text-sm leading-6 text-slate-600">{item.explanation}</p>}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    );
  }

  return (
    <div>
      <div className="sticky top-3 z-10 mb-5 flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
        <p className="text-sm font-semibold text-slate-600">{unanswered === 0 ? "All questions answered" : `${unanswered} unanswered`}</p>
        <p aria-label="Time remaining" className={`text-lg font-bold ${remaining < 60 ? "text-red-700" : "text-[#087F72]"}`}>{timeLabel}</p>
      </div>
      {error && <p role="alert" className="mb-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      <div className="space-y-5">
        {questions.map((question) => (
          <fieldset key={question.id} className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <legend className="px-1 font-bold">{question.position}. {question.prompt}</legend>
            <div className="mt-4 space-y-2">
              {question.options.map((option, index) => (
                <label key={option} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${answers[question.id] === index ? "border-[#087F72] bg-[#E5F5F1]" : "border-slate-200 hover:border-slate-400"}`}>
                  <input type="radio" name={question.id} checked={answers[question.id] === index} onChange={() => setAnswers((current) => ({ ...current, [question.id]: index }))} className="mt-1 accent-[#087F72]" />
                  <span className="leading-7">{option}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
      <button type="button" onClick={() => void submit(false)} disabled={submitting} className="mt-6 rounded-lg bg-[#087F72] px-5 py-3 font-semibold text-white disabled:opacity-60">{submitting ? "Submitting..." : "Submit assessment"}</button>
    </div>
  );
}
