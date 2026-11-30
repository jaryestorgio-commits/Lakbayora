import { Suspense } from "react";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { AssessmentCatalog } from "@/components/assessment/assessment-catalog";
import { AssessmentFrame, AssessmentLoadingState, AssessmentDataState, isMissingAssessmentTable } from "@/components/assessment/assessment-frame";

export const metadata: Metadata = {
  title: "Assessment Center",
  description: "Browse timed tourism and language assessments on LAKBAYORA.",
};

export default function AssessmentPage() {
  return <Suspense fallback={<AssessmentLoadingState />}><AssessmentContent /></Suspense>;
}

async function AssessmentContent() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("assessments")
    .select("id, title, slug, category, summary, instructions, time_limit_seconds")
    .eq("status", "published")
    .order("title");
  if (isMissingAssessmentTable(error)) return <AssessmentFrame><AssessmentDataState title="Assessment Center is not set up yet" message="Apply the Assessment Center migration before publishing assessments." tone="error" /></AssessmentFrame>;
  if (error) return <AssessmentFrame><AssessmentDataState title="Unable to load assessments" message="Supabase returned an error. Please try again later." tone="error" /></AssessmentFrame>;
  return <AssessmentFrame><AssessmentCatalog assessments={data ?? []} /></AssessmentFrame>;
}
