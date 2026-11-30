import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ScenarioPlayer } from "@/components/destination/scenario-player";
import { DestinationPageFrame, DestinationLoadingState, DestinationDataState, isMissingDestinationTable } from "@/components/destination/destination-page-frame";

type Props = { params: Promise<{ slug: string }> };

export const metadata: Metadata = {
  title: "Tourism simulation",
  description: "Practice a tourism scenario and save a server-validated score.",
};

export default function ScenarioPage({ params }: Props) {
  return <Suspense fallback={<DestinationLoadingState label="Loading scenario..." />}><ScenarioContent params={params} /></Suspense>;
}

async function ScenarioContent({ params }: Props) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: scenario, error } = await supabase
    .from("tourism_scenarios")
    .select("id, title, slug, scenario_type, summary, difficulty, steps")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  if (isMissingDestinationTable(error)) return <DestinationPageFrame><DestinationDataState title="Simulation Center is not set up yet" message="Apply the Sprint 6 migration before opening scenarios." tone="error" /></DestinationPageFrame>;
  if (error) return <DestinationPageFrame><DestinationDataState title="Unable to load scenario" message="Supabase returned an error. Please try again later." tone="error" /></DestinationPageFrame>;
  if (!scenario) notFound();

  const { data: authData } = await supabase.auth.getUser();
  let previousAttempt: { score: number; max_score: number; completed_at: string } | null = null;
  if (authData.user) {
    const { data } = await supabase
      .from("tourism_simulation_attempts")
      .select("score, max_score, completed_at")
      .eq("user_id", authData.user.id)
      .eq("scenario_id", scenario.id)
      .maybeSingle();
    previousAttempt = data;
  }

  const labels: Record<string, string> = {
    hotel_front_desk: "Hotel front desk",
    guest_complaint: "Guest complaint handling",
    restaurant_service: "Restaurant service",
    tour_guiding: "Tour guiding",
    travel_booking: "Travel booking",
  };
  const steps = Array.isArray(scenario.steps) ? scenario.steps as Array<{ prompt: string; choices: Array<{ text: string; points: number; feedback: string }>; explanation: string }> : [];

  return (
    <DestinationPageFrame>
      <Link href="/simulation" className="text-sm font-semibold text-[#087F72] hover:underline">← Simulation catalog</Link>
      <section className="mt-5 grid gap-6 lg:grid-cols-[1fr_18rem]">
        <div>
          <div className="rounded-3xl bg-[#102A43] p-6 text-white sm:p-8">
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full bg-white/10 px-3 py-1 text-sm font-semibold text-[#B9E6DC]">{labels[scenario.scenario_type]}</span>
              <span className="rounded-full bg-white/10 px-3 py-1 text-sm font-semibold capitalize">{scenario.difficulty}</span>
            </div>
            <h1 className="mt-5 text-3xl font-extrabold sm:text-4xl">{scenario.title}</h1>
            <p className="mt-4 max-w-3xl leading-7 text-slate-200">{scenario.summary}</p>
          </div>
          <div className="mt-6">
            {authData.user ? <ScenarioPlayer scenarioId={scenario.id} steps={steps} /> : (
              <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
                <h2 className="text-xl font-bold">Log in to play</h2>
                <p className="mt-3 leading-7 text-slate-600">Scenario previews are available, but saving scores requires an authenticated learner account.</p>
                <Link href="/login" className="mt-5 inline-flex rounded-lg bg-[#087F72] px-5 py-3 font-semibold text-white">Log in</Link>
              </div>
            )}
          </div>
        </div>
        <aside className="h-fit rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-widest text-[#087F72]">Saved attempt</p>
          {!authData.user ? <p className="mt-3 leading-6 text-slate-600">Log in to view and save your result.</p> : !previousAttempt ? <p className="mt-3 leading-6 text-slate-600">No completed attempt yet.</p> : <>
            <p className="mt-3 text-3xl font-bold">{previousAttempt.score} / {previousAttempt.max_score}</p>
            <p className="mt-2 text-sm text-slate-500">Completed {new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(previousAttempt.completed_at))}</p>
          </>}
        </aside>
      </section>
    </DestinationPageFrame>
  );
}
