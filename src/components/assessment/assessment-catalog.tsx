"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Assessment } from "@/lib/assessment/types";

const categoryLabels = { course: "Course", language: "Language", tourism: "Tourism" };

export function AssessmentCatalog({ assessments }: { assessments: Assessment[] }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const categories = ["all", "course", "language", "tourism"];
  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return assessments.filter((assessment) => {
      const matchesCategory = category === "all" || assessment.category === category;
      const text = [assessment.title, assessment.summary, assessment.instructions, assessment.category].join(" ").toLocaleLowerCase();
      return matchesCategory && (!query || text.includes(query));
    });
  }, [assessments, category, search]);

  return (
    <div>
      <section className="rounded-3xl bg-[#102A43] px-6 py-10 text-white sm:px-10 sm:py-14">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#B9E6DC]">LAKBAYORA / Assessment Center</p>
        <h1 className="mt-4 max-w-3xl text-3xl font-extrabold leading-tight sm:text-5xl">Check knowledge and understand next steps.</h1>
        <p className="mt-4 max-w-2xl leading-7 text-slate-200">Take timed course, language, and tourism assessments. Correct answers are revealed only after submission.</p>
        <Link href="/progress" className="mt-7 inline-flex rounded-lg bg-[#087F72] px-5 py-3 font-semibold text-white">View learning progress</Link>
      </section>
      <section aria-label="Assessments" className="mt-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-[#087F72]">Available assessments</p>
            <h2 className="mt-2 text-2xl font-bold sm:text-3xl">Choose a test</h2>
          </div>
          <label className="w-full lg:max-w-sm">
            <span className="sr-only">Search assessments</span>
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search assessments" className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-[#087F72] focus:ring-2 focus:ring-[#087F72]/20" />
          </label>
        </div>
        <div className="mt-5 flex gap-2 overflow-x-auto pb-2" aria-label="Filter assessments">
          {categories.map((value) => (
            <button key={value} type="button" aria-pressed={category === value} onClick={() => setCategory(value)} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${category === value ? "bg-[#087F72] text-white" : "border border-slate-300 bg-white text-slate-700 hover:border-[#087F72]"}`}>
              {value === "all" ? "All assessments" : categoryLabels[value as keyof typeof categoryLabels]}
            </button>
          ))}
        </div>
        {filtered.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <h3 className="text-lg font-bold">{assessments.length === 0 ? "No assessments published yet" : "No assessments match your filters"}</h3>
            <p className="mx-auto mt-2 max-w-xl leading-6 text-slate-600">{assessments.length === 0 ? "Published assessments will appear after the migration is applied." : "Try another search term or category."}</p>
            {assessments.length > 0 && <button type="button" onClick={() => { setSearch(""); setCategory("all"); }} className="mt-5 rounded-lg border border-[#087F72] px-4 py-2 font-semibold text-[#087F72]">Clear filters</button>}
          </div>
        ) : (
          <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((assessment) => (
              <article key={assessment.id} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
                <span className="w-fit rounded-full bg-[#E5F5F1] px-3 py-1 text-xs font-semibold text-[#087F72]">{categoryLabels[assessment.category]}</span>
                <h3 className="mt-5 text-xl font-bold">{assessment.title}</h3>
                <p className="mt-3 flex-1 leading-7 text-slate-600">{assessment.summary}</p>
                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                  <span className="text-sm text-slate-500">{Math.ceil(assessment.time_limit_seconds / 60)} min</span>
                  <Link href={`/assessment/${assessment.slug}`} className="font-semibold text-[#087F72] hover:underline">View assessment <span aria-hidden="true">→</span></Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
