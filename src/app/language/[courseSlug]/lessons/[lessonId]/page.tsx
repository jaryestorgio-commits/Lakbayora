import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { LessonCompletionButton } from "@/components/language/lesson-completion-button";
import { QuizForm } from "@/components/language/quiz-form";
import { isMissingLanguageTable, LanguageDataState, LanguageLoadingState, LanguagePageFrame } from "@/components/language/language-page-frame";

type Props = { params: Promise<{ courseSlug: string; lessonId: string }> };

export const metadata: Metadata = {
  title: "Language lesson",
  description: "Study an enrolled LAKBAYORA language lesson or securely scored quiz.",
};

export default function LanguageLessonPage({ params }: Props) {
  return <Suspense fallback={<LanguageLoadingState label="Loading lesson..." />}><LanguageLessonContent params={params} /></Suspense>;
}

async function LanguageLessonContent({ params }: Props) {
  const { courseSlug, lessonId } = await params;
  const supabase = await createClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError && authError.name !== "AuthSessionMissingError") return <LanguagePageFrame><LanguageDataState title="Unable to verify your account" message="Please try again." tone="error" /></LanguagePageFrame>;
  if (!authData.user) redirect("/login");

  const { data: lesson, error: lessonError } = await supabase
    .from("language_lessons")
    .select("id, course_id, title, slug, lesson_type, duration_minutes, position")
    .eq("id", lessonId)
    .maybeSingle();
  if (isMissingLanguageTable(lessonError)) return <LanguagePageFrame><LanguageDataState title="Language lessons are not set up yet" message="Apply the Language Academy migration before opening lessons." tone="error" /></LanguagePageFrame>;
  if (lessonError) return <LanguagePageFrame><LanguageDataState title="Unable to load lesson" message="Supabase returned an error while loading lesson content." tone="error" /></LanguagePageFrame>;
  if (!lesson) notFound();

  const { data: course, error: courseError } = await supabase
    .from("language_courses")
    .select("id, name, slug")
    .eq("id", lesson.course_id)
    .eq("slug", courseSlug)
    .eq("status", "published")
    .maybeSingle();
  if (courseError || !course) notFound();

  const { data: enrollment, error: enrollmentError } = await supabase
    .from("language_enrollments")
    .select("id")
    .eq("user_id", authData.user.id)
    .eq("course_id", course.id)
    .maybeSingle();
  if (enrollmentError) return <LanguagePageFrame><LanguageDataState title="Unable to verify enrollment" message="Enrollment could not be loaded." tone="error" /></LanguagePageFrame>;
  if (!enrollment) redirect(`/language/${course.slug}`);

  const { data: lessonContent, error: contentError } = await supabase.rpc(
    "get_language_lesson_content",
    { p_lesson_id: lesson.id },
  );
  if (contentError) return <LanguagePageFrame><LanguageDataState title="Unable to load lesson content" message="The lesson content could not be loaded securely. Please try again later." tone="error" /></LanguagePageFrame>;

  const { data: progress } = await supabase
    .from("language_lesson_progress")
    .select("completed")
    .eq("user_id", authData.user.id)
    .eq("lesson_id", lesson.id)
    .maybeSingle();

  const content = lessonContent as Record<string, unknown>;
  const instructions = typeof content.instructions === "string" ? content.instructions : "";
  const prompt = typeof content.prompt === "string" ? content.prompt : "";
  const questions = lesson.lesson_type === "quiz" && Array.isArray(content.questions)
    ? content.questions as Array<{ prompt: string; options: string[] }>
    : [];

  return (
    <LanguagePageFrame>
      <Link href={`/language/${course.slug}`} className="inline-flex items-center gap-2 text-sm font-semibold text-[#087F72] hover:underline">← Back to {course.name}</Link>
      <article className="mt-5 max-w-4xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
        <p className="text-sm font-semibold uppercase tracking-widest text-[#087F72]">{course.name} / {lesson.lesson_type} / Lesson {lesson.position}</p>
        <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl">{lesson.title}</h1>
        {lesson.duration_minutes !== null && <p className="mt-3 text-sm text-slate-500">{lesson.duration_minutes} min</p>}
        <div className="mt-8 border-t border-slate-100 pt-7">
          {instructions && <p className="whitespace-pre-wrap leading-8 text-slate-700">{instructions}</p>}
          {prompt && <div className="mt-6 rounded-2xl bg-[#E5F5F1] p-5"><p className="text-sm font-semibold uppercase tracking-widest text-[#087F72]">Practice task</p><p className="mt-2 leading-7 text-[#102A43]">{prompt}</p></div>}
          {lesson.lesson_type === "quiz" && <QuizForm lessonId={lesson.id} questions={questions} />}
          {lesson.lesson_type === "writing" && <label className="mt-6 block"><span className="text-sm font-semibold">Your response</span><textarea rows={7} className="mt-2 w-full rounded-xl border border-slate-300 p-4 outline-none focus:border-[#087F72] focus:ring-2 focus:ring-[#087F72]/20" placeholder="Write your response here..." /></label>}
          {lesson.lesson_type === "conversation" && <label className="mt-6 block"><span className="text-sm font-semibold">Your mini-dialogue</span><textarea rows={6} className="mt-2 w-full rounded-xl border border-slate-300 p-4 outline-none focus:border-[#087F72] focus:ring-2 focus:ring-[#087F72]/20" placeholder={"A: ...\nB: ..."} /></label>}
        </div>
        <div className="mt-8 border-t border-slate-100 pt-6">
          <LessonCompletionButton lessonId={lesson.id} initiallyCompleted={Boolean(progress?.completed)} />
        </div>
      </article>
    </LanguagePageFrame>
  );
}
