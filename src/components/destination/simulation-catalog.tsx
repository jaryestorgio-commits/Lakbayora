"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { TourismScenario } from "@/lib/destination/types";

const labels: Record<string, string> = {
  hotel_front_desk: "Hotel front desk",
  guest_complaint: "Guest complaint",
  restaurant_service: "Restaurant service",
  tour_guiding: "Tour guiding",
  travel_booking: "Travel booking",
};

export function SimulationCatalog({ scenarios }: { scenarios: TourismScenario[] }) {
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const types = ["all", ...Array.from(new Set(scenarios.map((scenario) => scenario.scenario_type)))];
  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return scenarios.filter((scenario) => {
      const matchesType = type === "all" || scenario.scenario_type === type;
      const text = [scenario.title, scenario.summary, scenario.difficulty, labels[scenario.scenario_type]].join(" ").toLocaleLowerCase();
      return matchesType && (!query || text.includes(query));
    });
  }, [scenarios, search, type]);

  return (
    <div>
      <section className="rounded-3xl bg-[#102A43] px-6 py-10 text-white sm:px-10 sm:py-14">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#B9E6DC]">LAKBAYORA / Tourism Simulation Center</p>
        <h1 className="mt-4 max-w-3xl text-3xl font-extrabold leading-tight sm:text-5xl">Practice professional tourism decisions.</h1>
        <p className="mt-4 max-w-2xl leading-7 text-slate-200">Respond to realistic classroom scenarios, receive immediate educational feedback, and save completed attempt scores to your learner account.</p>
      </section>
      <section aria-label="Simulation scenarios" className="mt-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-[#087F72]">Scenario library</p>
            <h2 className="mt-2 text-2xl font-bold sm:text-3xl">Choose a simulation</h2>
          </div>
          <label className="w-full lg:max-w-sm">
            <span className="sr-only">Search simulations</span>
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search scenarios" className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-[#087F72] focus:ring-2 focus:ring-[#087F72]/20" />
          </label>
        </div>
        <div className="mt-5 flex gap-2 overflow-x-auto pb-2" aria-label="Filter simulation types">
          {types.map((value) => (
            <button key={value} type="button" aria-pressed={type === value} onClick={() => setType(value)} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${type === value ? "bg-[#087F72] text-white" : "border border-slate-300 bg-white text-slate-700 hover:border-[#087F72]"}`}>
              {value === "all" ? "All scenarios" : labels[value]}
            </button>
          ))}
        </div>
        {filtered.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <h3 className="text-lg font-bold">{scenarios.length === 0 ? "No simulations published yet" : "No simulations match your filters"}</h3>
            <p className="mx-auto mt-2 max-w-xl leading-6 text-slate-600">{scenarios.length === 0 ? "Scenarios will appear after they are published in Supabase." : "Try another search or scenario type."}</p>
            {scenarios.length > 0 && <button type="button" onClick={() => { setSearch(""); setType("all"); }} className="mt-5 rounded-lg border border-[#087F72] px-4 py-2 font-semibold text-[#087F72]">Clear filters</button>}
          </div>
        ) : (
          <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((scenario) => (
              <article key={scenario.id} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
                <div className="flex flex-wrap gap-2">
                  <span className="rounded-full bg-[#E5F5F1] px-3 py-1 text-xs font-semibold text-[#087F72]">{labels[scenario.scenario_type]}</span>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold capitalize text-slate-600">{scenario.difficulty}</span>
                </div>
                <h3 className="mt-5 text-xl font-bold">{scenario.title}</h3>
                <p className="mt-3 flex-1 leading-7 text-slate-600">{scenario.summary}</p>
                <Link href={`/simulation/${scenario.slug}`} className="mt-5 border-t border-slate-100 pt-4 font-semibold text-[#087F72] hover:underline">Start scenario <span aria-hidden="true">→</span></Link>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
