import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { LessonCompletionButton } from "@/components/tourism/lesson-completion-button";
import {
  isMissingTourismTable,
  TourismDataState,
  TourismLoadingState,
  TourismPageFrame,
} from "@/components/tourism/tourism-page-frame";
import { createClient } from "@/lib/supabase/server";

type LessonPageProps = {
  params: Promise<{ courseSlug: string; lessonId: string }>;
};

export const metadata: Metadata = {
  title: "Tourism lesson",
  description: "Study an enrolled LAKBAYORA tourism and hospitality lesson.",
};

export default function TourismLessonPage({ params }: LessonPageProps) {
  return (
    <Suspense fallback={<TourismLoadingState label="Loading lesson..." />}>
      <TourismLessonContent params={params} />
    </Suspense>
  );
}

async function TourismLessonContent({ params }: LessonPageProps) {
  const { courseSlug, lessonId } = await params;
  const supabase = await createClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();

  if (authError && authError.name !== "AuthSessionMissingError") {
    return (
      <TourismPageFrame>
        <TourismDataState
          title="Unable to verify your account"
          message="Your lesson is unavailable because Supabase could not verify your session. Please try again."
          tone="error"
        />
      </TourismPageFrame>
    );
  }
  if (!authData.user) redirect("/login");

  const { data: lesson, error: lessonError } = await supabase
    .from("tourism_lessons")
    .select("id, module_id, title, content, duration_minutes, position")
    .eq("id", lessonId)
    .maybeSingle();

  if (isMissingTourismTable(lessonError)) {
    return (
      <TourismPageFrame>
        <TourismDataState
          title="Tourism lessons are not set up yet"
          message="Apply the Tourism Academy migration before opening lessons."
          tone="error"
        />
      </TourismPageFrame>
    );
  }
  if (lessonError) {
    return (
      <TourismPageFrame>
        <TourismDataState
          title="Unable to load lesson"
          message="Supabase returned an error while loading lesson content. Please try again later."
          tone="error"
        />
      </TourismPageFrame>
    );
  }
  if (!lesson) notFound();

  const { data: module, error: moduleError } = await supabase
    .from("tourism_course_modules")
    .select("id, course_id, title")
    .eq("id", lesson.module_id)
    .maybeSingle();

  if (moduleError) {
    return (
      <TourismPageFrame>
        <TourismDataState
          title={
            isMissingTourismTable(moduleError)
              ? "Course modules are not available"
              : "Unable to load lesson details"
          }
          message="The course outline could not be loaded. Please try again later."
          tone="error"
        />
      </TourismPageFrame>
    );
  }
  if (!module) notFound();

  const { data: course, error: courseError } = await supabase
    .from("tourism_courses")
    .select("id, title, slug, status")
    .eq("id", module.course_id)
    .eq("slug", courseSlug)
    .eq("status", "published")
    .maybeSingle();

  if (courseError) {
    return (
      <TourismPageFrame>
        <TourismDataState
          title={
            isMissingTourismTable(courseError)
              ? "Tourism courses are not set up yet"
              : "Unable to load course details"
          }
          message="The course outline could not be loaded. Please try again later."
          tone="error"
        />
      </TourismPageFrame>
    );
  }
  if (!course) notFound();

  const { data: progress, error: progressError } = await supabase
    .from("tourism_lesson_progress")
    .select("completed")
    .eq("user_id", authData.user.id)
    .eq("lesson_id", lesson.id)
    .maybeSingle();

  if (progressError && !isMissingTourismTable(progressError)) {
    return (
      <TourismPageFrame>
        <TourismDataState
          title="Unable to load lesson progress"
          message="The lesson is available, but its saved completion status could not be checked."
          tone="error"
        />
      </TourismPageFrame>
    );
  }

  return (
    <TourismPageFrame>
      <Link
        href={`/tourism/${course.slug}`}
        className="inline-flex items-center gap-2 text-sm font-semibold text-[#087F72] hover:underline"
      >
        <span aria-hidden="true">←</span> Back to {course.title}
      </Link>

      <article className="mt-5 max-w-4xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
        <p className="text-sm font-semibold uppercase tracking-widest text-[#087F72]">
          {course.title} / {module.title} / Lesson {lesson.position}
        </p>
        <h1 className="mt-4 text-3xl font-extrabold leading-tight sm:text-4xl">
          {lesson.title}
        </h1>
        {lesson.duration_minutes !== null && (
          <p className="mt-3 text-sm text-slate-500">
            {lesson.duration_minutes} min
          </p>
        )}

        <div className="mt-8 border-t border-slate-100 pt-7">
          {lesson.content ? (
            <div className="whitespace-pre-wrap break-words leading-8 text-slate-700">
              {lesson.content}
            </div>
          ) : (
            <p className="rounded-2xl bg-[#F5F7FA] p-5 leading-7 text-slate-600">
              Lesson content has not been published yet.
            </p>
          )}
        </div>

        {progressError ? (
          <div className="mt-8">
            <p role="alert" className="text-sm text-red-700">
              Progress tracking is not available until the Tourism Academy
              migration is applied.
            </p>
          </div>
        ) : (
          <div className="mt-8 border-t border-slate-100 pt-6">
            <LessonCompletionButton
              lessonId={lesson.id}
              initiallyCompleted={Boolean(progress?.completed)}
            />
          </div>
        )}
      </article>
    </TourismPageFrame>
  );
}
