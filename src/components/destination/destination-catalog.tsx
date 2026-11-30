"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Destination, DestinationCategory } from "@/lib/destination/types";

export function DestinationCatalog({ categories, destinations }: { categories: DestinationCategory[]; destinations: Destination[] }) {
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("all");
  const categoryNames = useMemo(() => new Map(categories.map((category) => [category.id, category.name])), [categories]);

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return destinations.filter((destination) => {
      const matchesCategory = categoryId === "all" || destination.category_id === categoryId;
      const text = [destination.name, destination.country, destination.region ?? "", destination.location, destination.summary,
        destination.category_id ? categoryNames.get(destination.category_id) ?? "" : ""].join(" ").toLocaleLowerCase();
      return matchesCategory && (!query || text.includes(query));
    });
  }, [categoryId, categoryNames, destinations, search]);

  return (
    <div>
      <section className="rounded-3xl bg-[#102A43] px-6 py-10 text-white sm:px-10 sm:py-14">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#B9E6DC]">LAKBAYORA / Destination Academy</p>
        <h1 className="mt-4 max-w-3xl text-3xl font-extrabold leading-tight sm:text-5xl">Explore places through culture and context.</h1>
        <p className="mt-4 max-w-2xl leading-7 text-slate-200">Learn about attractions, traditions, local food, and travel considerations. This is educational reference content, not live or real-time travel advice.</p>
        <Link href="/simulation" className="mt-7 inline-flex rounded-lg bg-[#087F72] px-5 py-3 font-semibold text-white hover:bg-[#06685F]">Open Simulation Center</Link>
      </section>

      <section aria-label="Destination catalog" className="mt-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-[#087F72]">Destination catalog</p>
            <h2 className="mt-2 text-2xl font-bold sm:text-3xl">Find a destination</h2>
          </div>
          <label className="w-full lg:max-w-sm">
            <span className="sr-only">Search destinations</span>
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search place or location" className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-[#087F72] focus:ring-2 focus:ring-[#087F72]/20" />
          </label>
        </div>

        <div className="mt-5 flex gap-2 overflow-x-auto pb-2" aria-label="Filter destinations by category">
          <FilterButton active={categoryId === "all"} onClick={() => setCategoryId("all")}>All destinations</FilterButton>
          {categories.map((category) => <FilterButton key={category.id} active={categoryId === category.id} onClick={() => setCategoryId(category.id)}>{category.name}</FilterButton>)}
        </div>

        {filtered.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <h3 className="text-lg font-bold">{destinations.length === 0 ? "No destinations published yet" : "No destinations match your filters"}</h3>
            <p className="mx-auto mt-2 max-w-xl leading-6 text-slate-600">{destinations.length === 0 ? "Destination entries will appear after the migration is applied and content is published in Supabase." : "Try another search term or category."}</p>
            {destinations.length > 0 && <button type="button" onClick={() => { setSearch(""); setCategoryId("all"); }} className="mt-5 rounded-lg border border-[#087F72] px-4 py-2 font-semibold text-[#087F72]">Clear filters</button>}
          </div>
        ) : (
          <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((destination) => (
              <article key={destination.id} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
                <div className="flex flex-wrap gap-2">
                  {destination.category_id && categoryNames.has(destination.category_id) && <span className="rounded-full bg-[#E5F5F1] px-3 py-1 text-xs font-semibold text-[#087F72]">{categoryNames.get(destination.category_id)}</span>}
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{destination.country}</span>
                </div>
                <h3 className="mt-5 text-xl font-bold">{destination.name}</h3>
                <p className="mt-1 text-sm font-medium text-[#087F72]">{destination.location}{destination.region ? ` · ${destination.region}` : ""}</p>
                <p className="mt-3 flex-1 leading-7 text-slate-600">{destination.summary}</p>
                <Link href={`/destinations/${destination.slug}`} className="mt-5 border-t border-slate-100 pt-4 font-semibold text-[#087F72] hover:underline">Explore destination <span aria-hidden="true">→</span></Link>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function FilterButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" aria-pressed={active} onClick={onClick} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${active ? "bg-[#087F72] text-white" : "border border-slate-300 bg-white text-slate-700 hover:border-[#087F72]"}`}>{children}</button>;
}
