import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { EnrollmentButton } from "@/components/language/enrollment-button";
import { isMissingLanguageTable, LanguageDataState, LanguageLoadingState, LanguagePageFrame } from "@/components/language/language-page-frame";

type Props = { params: Promise<{ courseSlug: string }> };

export const metadata: Metadata = {
  title: "Language course",
  description: "View LAKBAYORA course details, lessons, and saved learning progress.",
};

export default function LanguageCoursePage({ params }: Props) {
  return <Suspense fallback={<LanguageLoadingState label="Loading language course..." />}><LanguageCourseContent params={params} /></Suspense>;
}

async function LanguageCourseContent({ params }: Props) {
  const { courseSlug } = await params;
  const supabase = await createClient();
  const { data: course, error } = await supabase
    .from("language_courses")
    .select("id, name, native_name, code, slug, summary, description, level, estimated_minutes")
    .eq("slug", courseSlug)
    .eq("status", "published")
    .maybeSingle();

  if (isMissingLanguageTable(error)) return <LanguagePageFrame><LanguageDataState title="Language courses are not set up yet" message="Apply the Language Academy migration before opening course details." tone="error" /></LanguagePageFrame>;
  if (error) return <LanguagePageFrame><LanguageDataState title="Unable to load this language course" message="Supabase returned an error. Please try again later." tone="error" /></LanguagePageFrame>;
  if (!course) notFound();

  const { data: authData } = await supabase.auth.getUser();
  const user = authData.user;
  let enrollment = null;
  if (user) {
    const { data, error: enrollmentError } = await supabase.from("language_enrollments").select("id").eq("user_id", user.id).eq("course_id", course.id).maybeSingle();
    if (enrollmentError && !isMissingLanguageTable(enrollmentError)) return <LanguagePageFrame><LanguageDataState title="Unable to load enrollment" message="Enrollment data could not be loaded." tone="error" /></LanguagePageFrame>;
    enrollment = data;
  }

  const { data: lessons, error: lessonError } = enrollment
    ? await supabase.from("language_lessons").select("id, title, slug, lesson_type, duration_minutes, position").eq("course_id", course.id).order("position")
    : { data: null, error: null };

  let completedIds = new Set<string>();
  if (user && enrollment && lessons) {
    const { data: progress } = await supabase.from("language_lesson_progress").select("lesson_id").eq("user_id", user.id).eq("completed", true).in("lesson_id", lessons.map((lesson) => lesson.id));
    completedIds = new Set((progress ?? []).map((item) => item.lesson_id));
  }
  const lessonCount = lessons?.length ?? 0;
  const progressPercent = lessonCount > 0 ? Math.round((completedIds.size / lessonCount) * 100) : null;

  return (
    <LanguagePageFrame>
      <Link href="/language" className="inline-flex text-sm font-semibold text-[#087F72] hover:underline">← Language course catalog</Link>
      <section className="mt-5 rounded-3xl bg-[#102A43] p-6 text-white sm:p-10">
        <div className="flex flex-wrap gap-2">
          <span className="rounded-full bg-white/10 px-3 py-1 text-sm font-semibold text-[#B9E6DC]">{course.code.toUpperCase()}</span>
          <span className="rounded-full bg-white/10 px-3 py-1 text-sm font-semibold capitalize">{course.level.replaceAll("_", " ")}</span>
        </div>
        <h1 className="mt-5 text-3xl font-extrabold sm:text-5xl">{course.name}</h1>
        <p className="mt-2 text-lg text-[#B9E6DC]">{course.native_name}</p>
        {course.summary && <p className="mt-4 max-w-3xl text-lg leading-8 text-slate-200">{course.summary}</p>}
        <div className="mt-7"><EnrollmentButton courseId={course.id} initiallyEnrolled={Boolean(enrollment)} isAuthenticated={Boolean(user)} /></div>
      </section>

      <section className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-8">
          <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
            <h2 className="text-xl font-bold">Course overview</h2>
            <p className="mt-4 leading-7 text-slate-600">{course.description}</p>
          </section>
          <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
            <p className="text-sm font-semibold uppercase tracking-widest text-[#087F72]">Learning path</p>
            <h2 className="mt-2 text-2xl font-bold">Lessons and exercises</h2>
            {!enrollment ? (
              <p className="mt-5 rounded-2xl bg-[#F5F7FA] p-5 leading-6 text-slate-600">Enroll in this course to unlock its lesson content.</p>
            ) : lessonError ? (
              <p role="alert" className="mt-5 text-sm text-red-700">{isMissingLanguageTable(lessonError) ? "Apply the Language Academy migration to enable lessons." : "Lessons could not be loaded."}</p>
            ) : lessons?.length === 0 ? (
              <p className="mt-5 rounded-2xl bg-[#F5F7FA] p-5 text-slate-600">No lessons have been published for this course yet.</p>
            ) : (
              <ul className="mt-5 divide-y divide-slate-100">
                {lessons?.map((lesson) => (
                  <li key={lesson.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                    <span className="text-xs font-bold uppercase tracking-widest text-[#087F72]">{lesson.lesson_type}</span>
                    <Link href={`/language/${course.slug}/lessons/${lesson.id}`} className="mr-auto font-semibold hover:text-[#087F72] hover:underline">{lesson.title}</Link>
                    <span className="text-sm text-slate-500">{completedIds.has(lesson.id) ? "Completed" : lesson.duration_minutes ? `${lesson.duration_minutes} min` : "Lesson"}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
        <aside className="h-fit rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-widest text-[#087F72]">Your progress</p>
          {!enrollment ? <p className="mt-3 leading-6 text-slate-600">Enroll to save lesson completions and quiz attempts.</p> : lessonCount === 0 ? <p className="mt-3 leading-6 text-slate-600">Progress appears after lessons are published.</p> : <>
            <p className="mt-3 text-3xl font-bold">{progressPercent}%</p>
            <p className="mt-1 text-sm text-slate-600">{completedIds.size} of {lessonCount} lessons completed</p>
            <div role="progressbar" aria-label="Course progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progressPercent ?? 0} className="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-[#087F72]" style={{ width: `${progressPercent ?? 0}%` }} /></div>
          </>}
        </aside>
      </section>
    </LanguagePageFrame>
  );
}
