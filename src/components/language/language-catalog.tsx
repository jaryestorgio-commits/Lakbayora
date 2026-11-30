"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { LanguageCourse } from "@/lib/language/types";

const types = [
  ["all", "All languages"],
  ["filipino-cebuano", "Filipino / Cebuano"],
  ["international", "International"],
] as const;

export function LanguageCatalog({ courses }: { courses: LanguageCourse[] }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return courses.filter((course) => {
      const local = ["fil", "ceb"].includes(course.code);
      const matchesFilter = filter === "all" || (filter === "filipino-cebuano" ? local : !local);
      const text = [course.name, course.native_name, course.code, course.summary ?? "", course.description].join(" ").toLocaleLowerCase();
      return matchesFilter && (!query || text.includes(query));
    });
  }, [courses, filter, search]);

  return (
    <div>
      <section className="rounded-3xl bg-[#102A43] px-6 py-10 text-white sm:px-10 sm:py-14">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#B9E6DC]">LAKBAYORA / Language Academy</p>
        <h1 className="mt-4 max-w-3xl text-3xl font-extrabold leading-tight sm:text-5xl">Build confidence in every conversation.</h1>
        <p className="mt-4 max-w-2xl leading-7 text-slate-200">Learn Filipino and Cebuano alongside international languages through structured vocabulary, grammar, reading, writing, listening prompts, and quizzes.</p>
      </section>

      <section aria-label="Language courses" className="mt-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-[#087F72]">Course catalog</p>
            <h2 className="mt-2 text-2xl font-bold sm:text-3xl">Choose a language</h2>
          </div>
          <label className="w-full lg:max-w-sm">
            <span className="sr-only">Search languages</span>
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search languages" className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-[#087F72] focus:ring-2 focus:ring-[#087F72]/20" />
          </label>
        </div>

        <div className="mt-5 flex gap-2 overflow-x-auto pb-2" aria-label="Filter languages">
          {types.map(([value, label]) => (
            <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${filter === value ? "bg-[#087F72] text-white" : "border border-slate-300 bg-white text-slate-700 hover:border-[#087F72]"}`}>{label}</button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <h3 className="text-lg font-bold">{courses.length === 0 ? "No language courses published yet" : "No languages match your filters"}</h3>
            <p className="mx-auto mt-2 max-w-xl leading-6 text-slate-600">{courses.length === 0 ? "Published language courses will appear here after the Supabase migration is applied." : "Try another search term or filter."}</p>
            {courses.length > 0 && <button type="button" onClick={() => { setSearch(""); setFilter("all"); }} className="mt-5 rounded-lg border border-[#087F72] px-4 py-2 font-semibold text-[#087F72]">Clear filters</button>}
          </div>
        ) : (
          <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((course) => (
              <article key={course.id} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-[#E5F5F1] px-3 py-1 text-xs font-bold text-[#087F72]">{course.code.toUpperCase()}</span>
                  <span className="text-xs font-semibold capitalize text-slate-500">{course.level.replaceAll("_", " ")}</span>
                </div>
                <h3 className="mt-5 text-xl font-bold">{course.name}</h3>
                <p className="mt-1 font-medium text-[#087F72]">{course.native_name}</p>
                <p className="mt-3 flex-1 leading-7 text-slate-600">{course.summary || course.description}</p>
                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                  <span className="text-sm text-slate-500">{course.estimated_minutes ? `${course.estimated_minutes} min` : "Duration not set"}</span>
                  <Link href={`/language/${course.slug}`} className="font-semibold text-[#087F72] hover:underline">Start learning <span aria-hidden="true">→</span></Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
