import { Suspense } from "react";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { SimulationCatalog } from "@/components/destination/simulation-catalog";
import { DestinationPageFrame, DestinationLoadingState, DestinationDataState, isMissingDestinationTable } from "@/components/destination/destination-page-frame";

export const metadata: Metadata = {
  title: "Simulation Center",
  description: "Practice tourism service scenarios and review your saved results.",
};

export default function SimulationPage() {
  return <Suspense fallback={<DestinationLoadingState label="Loading simulation scenarios..." />}><SimulationContent /></Suspense>;
}

async function SimulationContent() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tourism_scenarios")
    .select("id, title, slug, scenario_type, summary, difficulty, steps")
    .eq("status", "published")
    .order("title");
  if (isMissingDestinationTable(error)) return <DestinationPageFrame><DestinationDataState title="Simulation Center is not set up yet" message="Apply the Destination and Simulation migration in supabase/migrations before publishing scenarios." tone="error" /></DestinationPageFrame>;
  if (error) return <DestinationPageFrame><DestinationDataState title="Unable to load simulations" message="Supabase returned an error. Please try again later." tone="error" /></DestinationPageFrame>;
  return <DestinationPageFrame><SimulationCatalog scenarios={data ?? []} /></DestinationPageFrame>;
}
