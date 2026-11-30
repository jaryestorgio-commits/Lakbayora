import { Suspense } from "react";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { LanguageCatalog } from "@/components/language/language-catalog";
import { isMissingLanguageTable, LanguageDataState, LanguageLoadingState, LanguagePageFrame } from "@/components/language/language-page-frame";

export const metadata: Metadata = {
  title: "Language Academy",
  description: "Explore LAKBAYORA language courses, lessons, and practice activities.",
};

export default function LanguageAcademyPage() {
  return (
    <Suspense fallback={<LanguageLoadingState />}>
      <LanguageAcademyContent />
    </Suspense>
  );
}

async function LanguageAcademyContent() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("language_courses")
    .select("id, name, native_name, code, slug, summary, description, level, estimated_minutes")
    .eq("status", "published")
    .order("name");

  if (isMissingLanguageTable(error)) {
    return <LanguagePageFrame><LanguageDataState title="Language Academy data is not set up yet" message="Apply the Language Academy migration in supabase/migrations before publishing language courses." tone="error" /></LanguagePageFrame>;
  }
  if (error) {
    return <LanguagePageFrame><LanguageDataState title="Unable to load language courses" message="Supabase returned an error while loading the catalog. Please try again later." tone="error" /></LanguagePageFrame>;
  }
  return <LanguagePageFrame><LanguageCatalog courses={data ?? []} /></LanguagePageFrame>;
}
