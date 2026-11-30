import { Suspense } from "react";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { TourismCatalog } from "@/components/tourism/tourism-catalog";
import {
  isMissingTourismTable,
  TourismDataState,
  TourismLoadingState,
  TourismPageFrame,
} from "@/components/tourism/tourism-page-frame";

export const metadata: Metadata = {
  title: "Tourism Academy",
  description: "Explore tourism and hospitality learning pathways on LAKBAYORA.",
};

export default function TourismAcademyPage() {
  return (
    <Suspense fallback={<TourismLoadingState />}>
      <TourismAcademyContent />
    </Suspense>
  );
}

async function TourismAcademyContent() {
  const supabase = await createClient();
  const [categoriesResult, coursesResult] = await Promise.all([
    supabase
      .from("tourism_categories")
      .select("id, name, slug, description")
      .order("name"),
    supabase
      .from("tourism_courses")
      .select(
        "id, category_id, title, slug, summary, description, level, estimated_minutes",
      )
      .eq("status", "published")
      .order("title"),
  ]);
  const errors = [categoriesResult.error, coursesResult.error];

  if (errors.some(isMissingTourismTable)) {
    return (
      <TourismPageFrame>
        <TourismDataState
          title="Tourism Academy data is not set up yet"
          message="Apply the Tourism Academy migration in supabase/migrations, then add real categories and published courses. No sample courses are displayed."
          tone="error"
        />
      </TourismPageFrame>
    );
  }

  if (errors.some(Boolean)) {
    return (
      <TourismPageFrame>
        <TourismDataState
          title="Unable to load tourism courses"
          message="Supabase returned an error while loading the catalog. Please try again later."
          tone="error"
        />
      </TourismPageFrame>
    );
  }

  return (
    <TourismPageFrame>
      <TourismCatalog
        categories={categoriesResult.data ?? []}
        courses={coursesResult.data ?? []}
      />
    </TourismPageFrame>
  );
}
