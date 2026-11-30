import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { AssessmentFrame, AssessmentLoadingState, AssessmentDataState } from "@/components/assessment/assessment-frame";

export const metadata: Metadata = {
  title: "Learning progress",
  description: "Review your saved LAKBAYORA courses, lesson completions, and assessment history.",
  robots: { index: false, follow: false },
};

export default function ProgressPage() {
  return <Suspense fallback={<AssessmentLoadingState label="Loading your learning progress..." />}><ProgressContent /></Suspense>;
}

async function ProgressContent() {
  await connection();
  const supabase = await createClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError && authError.name !== "AuthSessionMissingError") return <AssessmentFrame><AssessmentDataState title="Unable to verify your account" message="Please try logging in again." tone="error" /></AssessmentFrame>;
  if (!authData.user) redirect("/login");
  const userId = authData.user.id;

  const [
    tourismEnrollments,
    tourismProgress,
    languageEnrollments,
    languageProgress,
    languageQuizAttempts,
    assessmentAttempts,
    simulationAttempts,
  ] = await Promise.all([
    supabase.from("tourism_enrollments").select("course_id").eq("user_id", userId),
    supabase.from("tourism_lesson_progress").select("lesson_id, completed, completed_at").eq("user_id", userId).eq("completed", true),
    supabase.from("language_enrollments").select("course_id").eq("user_id", userId),
    supabase.from("language_lesson_progress").select("lesson_id, completed, completed_at").eq("user_id", userId).eq("completed", true),
    supabase.from("language_quiz_attempts").select("score, max_score, attempted_at").eq("user_id", userId).order("attempted_at", { ascending: false }),
    supabase.from("assessment_attempts").select("id, score, max_score, submitted_at").eq("user_id", userId).eq("status", "submitted").order("submitted_at", { ascending: false }),
    supabase.from("tourism_simulation_attempts").select("scenario_id, score, max_score, completed_at").eq("user_id", userId).order("completed_at", { ascending: false }),
  ]);

  const missingTable = [
    tourismEnrollments.error,
    tourismProgress.error,
    languageEnrollments.error,
    languageProgress.error,
    languageQuizAttempts.error,
    assessmentAttempts.error,
    simulationAttempts.error,
  ].some((error) => error?.code === "PGRST205");

  const unexpectedError = [
    tourismEnrollments.error,
    tourismProgress.error,
    languageEnrollments.error,
    languageProgress.error,
    languageQuizAttempts.error,
    assessmentAttempts.error,
    simulationAttempts.error,
  ].find((error) => error && error.code !== "PGRST205");
  if (unexpectedError) return <AssessmentFrame><AssessmentDataState title="Unable to load learning progress" message="One or more learner records could not be loaded. Please try again later." tone="error" /></AssessmentFrame>;

  const tourismCompleted = tourismProgress.data?.length ?? 0;
  const languageCompleted = languageProgress.data?.length ?? 0;
  const completedLessons = tourismCompleted + languageCompleted;
  const enrolledCourses = new Set([
    ...(tourismEnrollments.data ?? []).map((item) => item.course_id),
    ...(languageEnrollments.data ?? []).map((item) => item.course_id),
  ]).size;
  const assessmentHistory = assessmentAttempts.data ?? [];
  const simulationHistory = simulationAttempts.data ?? [];
  const languageQuizHistory = languageQuizAttempts.data ?? [];
  const assessmentAverage = assessmentHistory.length
    ? Math.round(assessmentHistory.reduce((total, item) => total + ((item.score ?? 0) / (item.max_score ?? 1)) * 100, 0) / assessmentHistory.length)
    : null;

  const activities: Array<{ label: string; detail: string; date: string }> = [];
  for (const item of tourismProgress.data ?? []) {
    if (item.completed_at) activities.push({ label: "Tourism lesson completed", detail: "Verified lesson completion", date: item.completed_at });
  }
  for (const item of languageProgress.data ?? []) {
    if (item.completed_at) activities.push({ label: "Language lesson completed", detail: "Verified lesson completion", date: item.completed_at });
  }
  for (const item of assessmentHistory) {
    if (item.submitted_at) activities.push({ label: "Assessment submitted", detail: `${item.score ?? 0} of ${item.max_score ?? 0}`, date: item.submitted_at });
  }
  for (const item of simulationHistory) {
    activities.push({ label: "Simulation completed", detail: `${item.score} of ${item.max_score}`, date: item.completed_at });
  }
  activities.sort((left, right) => new Date(right.date).getTime() - new Date(left.date).getTime());

  const achievements = [
    completedLessons >= 1 ? "First lesson completed" : null,
    completedLessons >= 5 ? "Five lessons completed" : null,
    assessmentHistory.length >= 1 ? "First assessment submitted" : null,
    simulationHistory.length >= 1 ? "First simulation completed" : null,
  ].filter((item): item is string => Boolean(item));

  return (
    <AssessmentFrame>
      {missingTable && <div className="mb-6"><AssessmentDataState title="Some progress records are not connected yet" message="Apply the remaining migrations to view all learner progress. No completion or score is estimated." /></div>}
      <section className="rounded-3xl bg-[#102A43] p-6 text-white sm:p-10">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#B9E6DC]">Learner progress</p>
        <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl">Your learning history</h1>
        <p className="mt-3 max-w-2xl leading-7 text-slate-200">Only saved course, lesson, assessment, and simulation records are shown.</p>
      </section>

      <section aria-label="Learning summary" className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard title="Enrolled courses" value={String(enrolledCourses)} detail="Tourism and language enrollments" />
        <SummaryCard title="Completed lessons" value={String(completedLessons)} detail="Verified completion records" />
        <SummaryCard title="Assessment average" value={assessmentAverage === null ? "—" : `${assessmentAverage}%`} detail={`${assessmentHistory.length} submitted assessment${assessmentHistory.length === 1 ? "" : "s"}`} />
        <SummaryCard title="Simulations" value={String(simulationHistory.length)} detail="Completed scenario attempts" />
      </section>

      <section className="mt-8 grid gap-6 lg:grid-cols-2">
        <ProgressPanel title="Assessment history" eyebrow="Quiz and test results">
          {assessmentHistory.length === 0 ? <EmptyText>No submitted assessments yet.</EmptyText> : (
            <ul className="space-y-3">
              {assessmentHistory.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-4">
                  <span className="text-sm text-slate-600">{item.submitted_at ? new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.submitted_at)) : "Submitted"}</span>
                  <strong>{item.score ?? 0} / {item.max_score ?? 0}</strong>
                </li>
              ))}
            </ul>
          )}
        </ProgressPanel>
        <ProgressPanel title="Language learning" eyebrow="Lessons and quizzes">
          <div className="grid grid-cols-2 gap-3">
            <SummaryCard title="Completed lessons" value={String(languageCompleted)} detail="Language lessons" />
            <SummaryCard title="Quiz attempts" value={String(languageQuizHistory.length)} detail="Saved language quizzes" />
          </div>
        </ProgressPanel>
        <ProgressPanel title="Simulation scores" eyebrow="Tourism practice">
          {simulationHistory.length === 0 ? <EmptyText>No completed simulations yet.</EmptyText> : (
            <ul className="space-y-3">
              {simulationHistory.map((item) => (
                <li key={item.scenario_id} className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-4">
                  <span className="text-sm text-slate-600">{new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(item.completed_at))}</span>
                  <strong>{item.score} / {item.max_score}</strong>
                </li>
              ))}
            </ul>
          )}
        </ProgressPanel>
        <ProgressPanel title="Achievements" eyebrow="Verified milestones">
          {achievements.length === 0 ? <EmptyText>Achievement milestones appear after verified learning activity.</EmptyText> : (
            <div className="grid gap-3 sm:grid-cols-2">
              {achievements.map((achievement) => <div key={achievement} className="rounded-xl bg-[#E5F5F1] p-4 font-semibold text-[#087F72]">{achievement}</div>)}
            </div>
          )}
        </ProgressPanel>
        <ProgressPanel title="Learning activity history" eyebrow="Latest records">
          {activities.length === 0 ? <EmptyText>No learning activity has been saved yet.</EmptyText> : (
            <ul className="divide-y divide-slate-100">
              {activities.slice(0, 12).map((activity, index) => (
                <li key={`${activity.label}-${activity.date}-${index}`} className="flex items-start justify-between gap-4 py-3">
                  <div><p className="font-semibold">{activity.label}</p><p className="mt-1 text-sm text-slate-600">{activity.detail}</p></div>
                  <time className="shrink-0 text-xs text-slate-500">{new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(activity.date))}</time>
                </li>
              ))}
            </ul>
          )}
        </ProgressPanel>
        <ProgressPanel title="Continue learning" eyebrow="Academy links">
          <div className="grid gap-3">
            <Link href="/tourism" className="rounded-xl border border-slate-200 p-4 font-semibold hover:border-[#087F72]">Tourism Academy →</Link>
            <Link href="/language" className="rounded-xl border border-slate-200 p-4 font-semibold hover:border-[#087F72]">Language Academy →</Link>
            <Link href="/assessment" className="rounded-xl border border-slate-200 p-4 font-semibold hover:border-[#087F72]">Assessment Center →</Link>
            <Link href="/simulation" className="rounded-xl border border-slate-200 p-4 font-semibold hover:border-[#087F72]">Simulation Center →</Link>
          </div>
        </ProgressPanel>
      </section>
    </AssessmentFrame>
  );
}

function SummaryCard({ title, value, detail }: { title: string; value: string; detail: string }) {
  return <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="text-sm font-semibold text-slate-600">{title}</h2><p className="mt-3 text-3xl font-bold">{value}</p><p className="mt-2 text-xs leading-5 text-slate-500">{detail}</p></article>;
}

function ProgressPanel({ title, eyebrow, children }: { title: string; eyebrow: string; children: React.ReactNode }) {
  return <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7"><p className="text-xs font-semibold uppercase tracking-widest text-[#087F72]">{eyebrow}</p><h2 className="mt-2 text-xl font-bold">{title}</h2><div className="mt-5">{children}</div></section>;
}

function EmptyText({ children }: { children: React.ReactNode }) {
  return <p className="rounded-2xl border border-dashed border-slate-300 bg-[#F5F7FA] p-5 text-sm leading-6 text-slate-600">{children}</p>;
}
