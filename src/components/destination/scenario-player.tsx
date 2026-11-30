"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Choice = { text: string; points: number; feedback: string };
type Step = { prompt: string; choices: Choice[]; explanation: string };

export function ScenarioPlayer({ scenarioId, steps }: { scenarioId: string; steps: Step[] }) {
  const [stepIndex, setStepIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [choices, setChoices] = useState<number[]>([]);
  const [finished, setFinished] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (
    !Array.isArray(steps) ||
    steps.length === 0 ||
    steps.some((item) =>
      !item ||
      !Array.isArray(item.choices) ||
      item.choices.length === 0 ||
      item.choices.some((choice) => !Number.isFinite(choice.points)),
    )
  ) {
    return <p className="rounded-2xl bg-[#F5F7FA] p-5 text-slate-600">This scenario has no published steps yet.</p>;
  }

  const step = steps[stepIndex];
  const maxScore = steps.reduce((total, item) => total + Math.max(...item.choices.map((choice) => choice.points)), 0);

  async function saveAttempt(finalChoices: number[]) {
    setSaving(true);
    setError("");
    try {
      const { data, error: saveError } = await createClient().rpc(
        "submit_tourism_simulation",
        { p_scenario_id: scenarioId, p_choices: finalChoices },
      );
      if (saveError) {
        setError("Unable to save this simulation result. Please try again.");
      } else if (
        data &&
        typeof data.score === "number" &&
        typeof data.max_score === "number"
      ) {
        setScore(data.score);
        setFinished(true);
      } else {
        setError("The simulation result could not be verified. Please try again.");
      }
    } catch {
      setError("Unable to save this simulation result. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function continueScenario() {
    if (selected === null || saving) return;
    const choice = step.choices[selected];
    const nextScore = score + choice.points;
    const nextChoices = [...choices, selected];
    setSelected(null);
    if (stepIndex === steps.length - 1) {
      await saveAttempt(nextChoices);
    } else {
      setChoices(nextChoices);
      setScore(nextScore);
      setStepIndex((current) => current + 1);
    }
  }

  if (finished) {
    return (
      <section aria-live="polite" className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-widest text-[#087F72]">Simulation complete</p>
        <h2 className="mt-3 text-3xl font-bold">{score} / {maxScore}</h2>
        <p className="mt-3 leading-7 text-slate-600">Your score is calculated and saved by the server.</p>
        {saving && <p className="mt-4 text-sm text-slate-500">Saving result...</p>}
        {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
        <button type="button" onClick={() => { setStepIndex(0); setSelected(null); setScore(0); setChoices([]); setFinished(false); setError(""); }} className="mt-6 rounded-lg border border-[#087F72] px-4 py-2.5 font-semibold text-[#087F72] hover:bg-[#E5F5F1]">Try again</button>
      </section>
    );
  }

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm font-semibold uppercase tracking-widest text-[#087F72]">Decision {stepIndex + 1} of {steps.length}</p>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">Interactive</span>
      </div>
      <h2 className="mt-5 text-xl font-bold leading-8 sm:text-2xl">{step.prompt}</h2>
      <div className="mt-6 space-y-3">
        {step.choices.map((choice, index) => (
          <label key={choice.text} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${selected === index ? "border-[#087F72] bg-[#E5F5F1]" : "border-slate-200 hover:border-slate-400"}`}>
            <input type="radio" name={`step-${stepIndex}`} checked={selected === index} disabled={saving} onChange={() => setSelected(index)} className="mt-1 accent-[#087F72]" />
            <span className="leading-7">{choice.text}</span>
          </label>
        ))}
      </div>
      {selected !== null && (
        <div role="status" className="mt-5 rounded-2xl bg-[#F5F7FA] p-5">
          <p className="font-semibold text-[#102A43]">Feedback</p>
          <p className="mt-2 leading-7 text-slate-600">{step.choices[selected].feedback}</p>
        </div>
      )}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-slate-500">Service guidance: {step.explanation}</p>
        <button type="button" disabled={selected === null || saving} onClick={() => void continueScenario()} className="rounded-lg bg-[#087F72] px-5 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">
          {saving ? "Saving result..." : stepIndex === steps.length - 1 ? "Finish scenario" : "Continue"}
        </button>
      </div>
    </section>
  );
}
