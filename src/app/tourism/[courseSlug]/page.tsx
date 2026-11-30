import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EnrollmentButton } from "@/components/tourism/enrollment-button";
import {
  isMissingTourismTable,
  TourismDataState,
  TourismLoadingState,
  TourismPageFrame,
} from "@/components/tourism/tourism-page-frame";
import { createClient } from "@/lib/supabase/server";

type CoursePageProps = {
  params: Promise<{ courseSlug: string }>;
};

export const metadata: Metadata = {
  title: "Tourism course",
  description: "View tourism course details, curriculum, and saved progress.",
};

export default function TourismCoursePage({ params }: CoursePageProps) {
  return (
    <Suspense fallback={<TourismLoadingState label="Loading course details..." />}>
      <TourismCourseContent params={params} />
    </Suspense>
  );
}

async function TourismCourseContent({ params }: CoursePageProps) {
  const { courseSlug } = await params;
  const supabase = await createClient();
  const { data: course, error: courseError } = await supabase
    .from("tourism_courses")
    .select(
      "id, category_id, title, slug, summary, description, level, estimated_minutes",
    )
    .eq("slug", courseSlug)
    .eq("status", "published")
    .maybeSingle();

  if (isMissingTourismTable(courseError)) {
    return (
      <TourismPageFrame>
        <TourismDataState
          title="Tourism courses are not set up yet"
          message="Apply the Tourism Academy migration and publish real course content before opening course details."
          tone="error"
        />
      </TourismPageFrame>
    );
  }

  if (courseError) {
    return (
      <TourismPageFrame>
        <TourismDataState
          title="Unable to load this course"
          message="Supabase returned an error while loading the course. Please try again later."
          tone="error"
        />
      </TourismPageFrame>
    );
  }
  if (!course) notFound();

  let categoryName: string | null = null;
  if (course.category_id) {
    const { data: category, error: categoryError } = await supabase
      .from("tourism_categories")
      .select("name")
      .eq("id", course.category_id)
      .maybeSingle();
    if (categoryError && !isMissingTourismTable(categoryError)) {
      return (
        <TourismPageFrame>
          <TourismDataState
            title="Unable to load course category"
            message="The course is available, but its category could not be loaded."
            tone="error"
          />
        </TourismPageFrame>
      );
    }
    categoryName = category?.name ?? null;
  }

  const { data: modules, error: moduleError } = await supabase
    .from("tourism_course_modules")
    .select("id, course_id, title, description, position")
    .eq("course_id", course.id)
    .order("position");

  if (moduleError) {
    return (
      <TourismPageFrame>
        <TourismDataState
          title={
            isMissingTourismTable(moduleError)
              ? "Course modules are not available"
              : "Unable to load course modules"
          }
          message="Apply the Tourism Academy migration or try again later."
          tone="error"
        />
      </TourismPageFrame>
    );
  }

  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError && authError.name !== "AuthSessionMissingError") {
    return (
      <TourismPageFrame>
        <TourismDataState
          title="Unable to verify your account"
          message="Course details are temporarily unavailable because your Supabase session could not be checked."
          tone="error"
        />
      </TourismPageFrame>
    );
  }

  const user = authData.user;
  let enrollment: { id: string } | null = null;
  if (user) {
    const { data, error: enrollmentError } = await supabase
      .from("tourism_enrollments")
      .select("id")
      .eq("user_id", user.id)
      .eq("course_id", course.id)
      .maybeSingle();
    if (enrollmentError) {
      return (
        <TourismPageFrame>
          <TourismDataState
            title={
              isMissingTourismTable(enrollmentError)
                ? "Enrollment is not set up yet"
                : "Unable to load enrollment"
            }
            message="Apply the Tourism Academy migration or try again later."
            tone="error"
          />
        </TourismPageFrame>
      );
    }
    enrollment = data;
  }

  const moduleIds = (modules ?? []).map((module) => module.id);
  let lessons: Array<{
    id: string;
    module_id: string;
    title: string;
    content: string;
    duration_minutes: number | null;
    position: number;
  }> = [];
  let lessonError: { code?: string } | null = null;
  if (enrollment && moduleIds.length > 0) {
    const result = await supabase
      .from("tourism_lessons")
      .select("id, module_id, title, content, duration_minutes, position")
      .in("module_id", moduleIds)
      .order("position");
    lessons = result.data ?? [];
    lessonError = result.error;
  }

  let completedLessonIds = new Set<string>();
  let progressError: { code?: string } | null = null;
  if (user && enrollment && lessons.length > 0) {
    const result = await supabase
      .from("tourism_lesson_progress")
      .select("lesson_id")
      .eq("user_id", user.id)
      .eq("completed", true)
      .in(
        "lesson_id",
        lessons.map((lesson) => lesson.id),
      );
    if (result.data) {
      completedLessonIds = new Set(result.data.map((item) => item.lesson_id));
    }
    progressError = result.error;
  }

  const estimatedTime =
    course.estimated_minutes === null
      ? "Duration not set"
      : `${course.estimated_minutes} min`;
  const completedCount = completedLessonIds.size;
  const progressPercent =
    lessons.length > 0 && !progressError
      ? Math.round((completedCount / lessons.length) * 100)
      : null;

  return (
    <TourismPageFrame>
      <Link
        href="/tourism"
        className="inline-flex items-center gap-2 text-sm font-semibold text-[#087F72] hover:underline"
      >
        <span aria-hidden="true">←</span> Tourism course catalog
      </Link>

      <section className="mt-5 rounded-3xl bg-[#102A43] p-6 text-white shadow-sm sm:p-10">
        <div className="flex flex-wrap gap-2">
          {categoryName && (
            <span className="rounded-full bg-white/10 px-3 py-1 text-sm font-semibold text-[#B9E6DC]">
              {categoryName}
            </span>
          )}
          <span className="rounded-full bg-white/10 px-3 py-1 text-sm font-semibold capitalize text-slate-100">
            {course.level.replaceAll("_", " ")}
          </span>
          <span className="rounded-full bg-white/10 px-3 py-1 text-sm font-semibold text-slate-100">
            {estimatedTime}
          </span>
        </div>
        <h1 className="mt-5 max-w-4xl text-3xl font-extrabold leading-tight sm:text-5xl">
          {course.title}
        </h1>
        {course.summary && (
          <p className="mt-4 max-w-3xl text-lg leading-8 text-slate-200">
            {course.summary}
          </p>
        )}
        <div className="mt-7">
          <EnrollmentButton
            courseId={course.id}
            initiallyEnrolled={Boolean(enrollment)}
            isAuthenticated={Boolean(user)}
          />
        </div>
      </section>

      <section className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-8">
          <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
            <h2 className="text-xl font-bold">Course overview</h2>
            <p className="mt-4 whitespace-pre-wrap leading-7 text-slate-600">
              {course.description || "A course overview has not been published yet."}
            </p>
          </section>

          <section
            aria-labelledby="curriculum-heading"
            className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8"
          >
            <p className="text-sm font-semibold uppercase tracking-widest text-[#087F72]">
              Course outline
            </p>
            <h2 id="curriculum-heading" className="mt-2 text-2xl font-bold">
              Modules and lessons
            </h2>
            {(modules ?? []).length === 0 ? (
              <p className="mt-5 rounded-2xl bg-[#F5F7FA] p-5 leading-6 text-slate-600">
                No modules have been published for this course yet.
              </p>
            ) : (
              <div className="mt-5 space-y-4">
                {(modules ?? []).map((module) => {
                  const moduleLessons = lessons
                    .filter((lesson) => lesson.module_id === module.id)
                    .sort((left, right) => left.position - right.position);

                  return (
                    <section
                      key={module.id}
                      className="rounded-2xl border border-slate-200 p-5"
                    >
                      <p className="text-xs font-semibold uppercase tracking-widest text-[#087F72]">
                        Module {module.position}
                      </p>
                      <h3 className="mt-2 text-lg font-bold">{module.title}</h3>
                      {module.description && (
                        <p className="mt-2 leading-6 text-slate-600">
                          {module.description}
                        </p>
                      )}
                      {lessonError ? (
                        <p role="alert" className="mt-4 text-sm text-red-700">
                          {isMissingTourismTable(lessonError)
                            ? "Lesson data is not available. Apply the Tourism Academy migration."
                            : "Lesson data could not be loaded."}
                        </p>
                      ) : !enrollment ? (
                        <p className="mt-4 text-sm text-slate-500">
                          Enroll in this course to unlock lessons.
                        </p>
                      ) : moduleLessons.length === 0 ? (
                        <p className="mt-4 text-sm text-slate-500">
                          No lessons have been published in this module.
                        </p>
                      ) : (
                        <ul className="mt-4 divide-y divide-slate-100">
                          {moduleLessons.map((lesson) => (
                            <li
                              key={lesson.id}
                              className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                            >
                              <Link
                                href={`/tourism/${course.slug}/lessons/${lesson.id}`}
                                className="font-medium text-[#102A43] hover:text-[#087F72] hover:underline"
                              >
                                {lesson.title}
                              </Link>
                              <span className="text-sm text-slate-500">
                                {completedLessonIds.has(lesson.id)
                                  ? "Completed"
                                  : lesson.duration_minutes === null
                                    ? "Lesson"
                                    : `${lesson.duration_minutes} min`}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </section>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        <aside className="h-fit rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-widest text-[#087F72]">
            Your progress
          </p>
          {!enrollment ? (
            <p className="mt-3 leading-6 text-slate-600">
              Enroll to save lesson completions and see your progress here.
            </p>
          ) : progressError ? (
            <p role="alert" className="mt-3 leading-6 text-red-700">
              {isMissingTourismTable(progressError)
                ? "Progress tracking is not available until the migration is applied."
                : "Progress could not be loaded. Please try again."}
            </p>
          ) : lessonError ? (
            <p role="alert" className="mt-3 leading-6 text-red-700">
              {isMissingTourismTable(lessonError)
                ? "Lesson data is not available until the migration is applied."
                : "Lessons could not be loaded, so progress is unavailable."}
            </p>
          ) : lessons.length === 0 ? (
            <p className="mt-3 leading-6 text-slate-600">
              Progress will appear after lessons are published.
            </p>
          ) : (
            <>
              <p className="mt-3 text-3xl font-bold">
                {progressPercent}%
              </p>
              <p className="mt-1 text-sm text-slate-600">
                {completedCount} of {lessons.length} lessons completed
              </p>
              <div
                role="progressbar"
                aria-label="Course progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progressPercent ?? 0}
                className="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-100"
              >
                <div
                  className="h-full rounded-full bg-[#087F72] transition-all"
                  style={{ width: `${progressPercent ?? 0}%` }}
                />
              </div>
            </>
          )}
        </aside>
      </section>
    </TourismPageFrame>
  );
}
