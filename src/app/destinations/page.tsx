import { Suspense } from "react";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { DestinationCatalog } from "@/components/destination/destination-catalog";
import { DestinationPageFrame, DestinationLoadingState, DestinationDataState, isMissingDestinationTable } from "@/components/destination/destination-page-frame";

export const metadata: Metadata = {
  title: "Destination Academy",
  description: "Explore Philippine destinations, culture, attractions, and responsible travel guidance.",
};

export default function DestinationsPage() {
  return (
    <Suspense fallback={<DestinationLoadingState />}>
      <DestinationsContent />
    </Suspense>
  );
}

async function DestinationsContent() {
  const supabase = await createClient();
  const [categoryResult, destinationResult] = await Promise.all([
    supabase.from("destination_categories").select("id, name, slug, description").order("name"),
    supabase.from("destinations").select("id, category_id, name, slug, country, region, location, summary, attractions, culture, cuisine, travel_tips, safety_info").eq("status", "published").order("name"),
  ]);
  if ([categoryResult.error, destinationResult.error].some(isMissingDestinationTable)) {
    return <DestinationPageFrame><DestinationDataState title="Destination Academy is not set up yet" message="Apply the Destination Academy migration in supabase/migrations before publishing destinations." tone="error" /></DestinationPageFrame>;
  }
  if (categoryResult.error || destinationResult.error) {
    return <DestinationPageFrame><DestinationDataState title="Unable to load destinations" message="Supabase returned an error while loading destination content. Please try again later." tone="error" /></DestinationPageFrame>;
  }
  return <DestinationPageFrame><DestinationCatalog categories={categoryResult.data ?? []} destinations={destinationResult.data ?? []} /></DestinationPageFrame>;
}
