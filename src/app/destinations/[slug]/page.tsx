import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DestinationPageFrame, DestinationLoadingState, DestinationDataState, isMissingDestinationTable } from "@/components/destination/destination-page-frame";

type Props = { params: Promise<{ slug: string }> };

export const metadata: Metadata = {
  title: "Destination details",
  description: "Read educational destination, culture, travel, and safety information.",
};

export default function DestinationDetailPage({ params }: Props) {
  return <Suspense fallback={<DestinationLoadingState label="Loading destination..." />}><DestinationDetailContent params={params} /></Suspense>;
}

async function DestinationDetailContent({ params }: Props) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: destination, error } = await supabase
    .from("destinations")
    .select("id, category_id, name, slug, country, region, location, summary, attractions, culture, cuisine, travel_tips, safety_info")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  if (isMissingDestinationTable(error)) return <DestinationPageFrame><DestinationDataState title="Destination Academy is not set up yet" message="Apply the Destination Academy migration before opening destination details." tone="error" /></DestinationPageFrame>;
  if (error) return <DestinationPageFrame><DestinationDataState title="Unable to load destination" message="Supabase returned an error. Please try again later." tone="error" /></DestinationPageFrame>;
  if (!destination) notFound();

  let categoryName: string | null = null;
  if (destination.category_id) {
    const { data } = await supabase.from("destination_categories").select("name").eq("id", destination.category_id).maybeSingle();
    categoryName = data?.name ?? null;
  }
  const sections = [
    ["Tourist attractions", destination.attractions],
    ["Culture and traditions", destination.culture],
    ["Local food and cuisine", destination.cuisine],
    ["Travel tips", destination.travel_tips],
    ["Safety information", destination.safety_info],
  ] as const;

  return (
    <DestinationPageFrame>
      <Link href="/destinations" className="text-sm font-semibold text-[#087F72] hover:underline">← Destination catalog</Link>
      <section className="mt-5 rounded-3xl bg-[#102A43] p-6 text-white sm:p-10">
        <div className="flex flex-wrap gap-2">
          {categoryName && <span className="rounded-full bg-white/10 px-3 py-1 text-sm font-semibold text-[#B9E6DC]">{categoryName}</span>}
          <span className="rounded-full bg-white/10 px-3 py-1 text-sm font-semibold">{destination.country}</span>
        </div>
        <h1 className="mt-5 text-3xl font-extrabold sm:text-5xl">{destination.name}</h1>
        <p className="mt-3 text-lg text-[#B9E6DC]">{destination.location}{destination.region ? ` · ${destination.region}` : ""}</p>
        <p className="mt-5 max-w-3xl text-lg leading-8 text-slate-200">{destination.summary}</p>
      </section>
      <p className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 text-sm leading-6 text-slate-600">Information is static educational reference content and may change. Verify official transport, permit, weather, and safety guidance before travel.</p>
      <section className="mt-6 grid gap-5 md:grid-cols-2">
        {sections.map(([title, values]) => (
          <article key={title} className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-xl font-bold">{title}</h2>
            {Array.isArray(values) && values.length > 0 ? (
              <ul className="mt-4 space-y-3">
                {values.map((value) => <li key={String(value)} className="flex gap-3 leading-7 text-slate-600"><span className="mt-3 h-1.5 w-1.5 shrink-0 rounded-full bg-[#087F72]" /><span>{String(value)}</span></li>)}
              </ul>
            ) : <p className="mt-4 leading-7 text-slate-500">No published information has been added yet.</p>}
          </article>
        ))}
      </section>
    </DestinationPageFrame>
  );
}
