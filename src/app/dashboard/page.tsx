import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { LogoutButton } from "@/components/logout-button";
import { createClient } from "@/lib/supabase/server";
import { DynamicHTMLPreludeState } from "next/dist/server/app-render/postponed-state";

export const metadata: Metadata = {
  title: "Learner dashboard",
  description: "View your LAKBAYORA account and saved learning activity.",
  robots: { index: false, follow: false },
};

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#F5F7FA] px-6 py-10 text-[#102A43]">
          <div className="mx-auto max-w-7xl animate-pulse">
            <div className="h-10 w-64 rounded-lg bg-slate-200" />
            <div className="mt-8 h-48 rounded-3xl bg-slate-200" />
            <p className="mt-5 text-sm text-slate-500">
              Loading your learner dashboard...
            </p>
          </div>
        </main>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}

async function DashboardContent() {
  await connection();

  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();

  if (error && error.name !== "AuthSessionMissingError") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F5F7FA] px-5 py-10 text-[#102A43]">
        <section className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <p className="font-semibold uppercase tracking-widest text-[#087F72]">
            Account access
          </p>
          <h1 className="mt-3 text-2xl font-bold">
            Unable to verify your session
          </h1>
          <p className="mt-3 text-slate-600">
            Please try again or log in again.
          </p>
          <Link
            href="/login"
            className="mt-5 inline-flex rounded-lg bg-[#087F72] px-4 py-2 font-semibold text-white hover:bg-[#06685F]"
          >
            Go to login
          </Link>
        </section>
      </main>
    );
  }

  if (!data.user) {
    redirect("/login");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("full_name, email, role, created_at")
    .eq("id", data.user.id)
    .maybeSingle();
  const [
    tourismEnrollments,
    tourismProgress,
    languageEnrollments,
    languageProgress,
  ] = await Promise.all([
    supabase.from("tourism_enrollments").select("course_id").eq("user_id", data.user.id),
    supabase.from("tourism_lesson_progress").select("lesson_id, completed_at").eq("user_id", data.user.id).eq("completed", true),
    supabase.from("language_enrollments").select("course_id").eq("user_id", data.user.id),
    supabase.from("language_lesson_progress").select("lesson_id, completed_at").eq("user_id", data.user.id).eq("completed", true),
  ]);
  const learningErrors = [
    tourismEnrollments.error,
    tourismProgress.error,
    languageEnrollments.error,
    languageProgress.error,
  ];
  const missingLearningTables = learningErrors.some((error) => error?.code === "PGRST205");
  const learningError = learningErrors.find((error) => error && error.code !== "PGRST205");
  const enrolledCourseCount = new Set([
    ...(tourismEnrollments.data ?? []).map((item) => item.course_id),
    ...(languageEnrollments.data ?? []).map((item) => item.course_id),
  ]).size;
  const completedLessons =
    (tourismProgress.data?.length ?? 0) + (languageProgress.data?.length ?? 0);
  const recentActivities = [
    ...(tourismProgress.data ?? []).map((item) => ({
      label: "Tourism lesson completed",
      date: item.completed_at,
    })),
    ...(languageProgress.data ?? []).map((item) => ({
      label: "Language lesson completed",
      date: item.completed_at,
    })),
  ]
    .filter((item) => item.date)
    .sort((left, right) => new Date(right.date!).getTime() - new Date(left.date!).getTime())
    .slice(0, 5);
  const profileTableMissing = profileError?.code === "PGRST205";
  const metadataName = data.user.user_metadata?.full_name;
  const profileName =
    typeof profile?.full_name === "string" ? profile.full_name.trim() : "";
  const displayName =
    profileName ||
    (typeof metadataName === "string" ? metadataName.trim() : "") ||
    data.user.email ||
    "Learner";
  const role =
    typeof profile?.role === "string" ? profile.role : "Not available";
  const email =
    data.user.email ??
    (typeof profile?.email === "string" ? profile.email : null);
  const memberSince = new Intl.DateTimeFormat("en", {
    month: "long",
    year: "numeric",
  }).format(new Date(data.user.created_at));

  return (
    <main className="min-h-screen bg-[#F5F7FA] text-[#102A43]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <Link href="/" className="text-2xl font-extrabold tracking-tight">
            LAKBAY<span className="text-[#087F72]">ORA</span>
          </Link>
          <LogoutButton />
        </div>
      </header>
      <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <section className="grid gap-6 lg:grid-cols-[1.35fr_0.85fr]">
          <div className="relative overflow-hidden rounded-3xl bg-[#102A43] p-7 text-white shadow-sm sm:p-9">
            <div className="relative z-10">
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#B9E6DC]">
                Learner dashboard
              </p>
              <h1 className="mt-4 text-3xl font-bold leading-tight sm:text-4xl">
                Welcome, {displayName}
              </h1>
              <p className="mt-3 max-w-xl leading-7 text-slate-200">
                Your learning overview and academy shortcuts are here. Course
                activity will appear when learning data is connected.
              </p>
              <span className="mt-6 inline-flex rounded-full bg-white/10 px-3 py-1.5 text-sm font-medium text-[#E5F5F1]">
                Signed in
              </span>
            </div>
            <div className="absolute -right-10 -top-14 h-56 w-56 rounded-full bg-[#087F72]/50 blur-3xl" />
            <div className="absolute -bottom-24 right-24 h-52 w-52 rounded-full bg-[#D6A64F]/20 blur-3xl" />
          </div>

          <section
            aria-labelledby="profile-heading"
            className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-widest text-[#087F72]">
                  Account
                </p>
                <h2 id="profile-heading" className="mt-2 text-xl font-bold">
                  Profile summary
                </h2>
              </div>
              <div
                aria-hidden="true"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E5F5F1] font-bold text-[#087F72]"
              >
                {displayName.slice(0, 1).toUpperCase()}
              </div>
            </div>
            <dl className="mt-5 space-y-4">
              <ProfileField label="Name" value={displayName} />
              <ProfileField label="Email" value={email ?? "Not provided"} />
              <ProfileField label="Role" value={role} />
              <ProfileField label="Member since" value={memberSince} />
            </dl>
            {profileTableMissing && (
              <p
                role="status"
                className="mt-5 rounded-xl bg-[#E5F5F1] p-3 text-sm leading-6 text-[#102A43]"
              >
                Saved profile details and role will be available after the
                profiles migration is applied in Supabase.
              </p>
            )}
            {profileError && !profileTableMissing && (
              <p
                role="alert"
                className="mt-5 rounded-xl bg-red-50 p-3 text-sm leading-6 text-red-700"
              >
                Profile details could not be loaded. Your authenticated account
                information is shown where available.
              </p>
            )}
          </section>
        </section>

        {learningError && (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            Learning activity could not be loaded. Please try again later.
          </p>
        )}
        {missingLearningTables && (
          <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            Some learning totals are unavailable until the academy migrations are applied.
          </p>
        )}

        <section aria-label="Learning overview" className="grid gap-4 sm:grid-cols-3">
          <OverviewCard
            title="Enrolled courses"
            value={learningError || missingLearningTables ? "—" : String(enrolledCourseCount)}
            detail={learningError || missingLearningTables ? "Learning data unavailable" : "Tourism and language courses"}
          />
          <OverviewCard
            title="Completed lessons"
            value={learningError || missingLearningTables ? "—" : String(completedLessons)}
            detail={learningError || missingLearningTables ? "Learning data unavailable" : "Verified completion records"}
          />
          <OverviewCard
            title="Learning progress"
            value="View"
            detail="Open your saved learning history"
          />
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <DashboardPanel title="Enrolled courses" eyebrow="Your learning">
            {learningError || missingLearningTables ? (
              <UnavailableState>Enrollment details are temporarily unavailable.</UnavailableState>
            ) : enrolledCourseCount === 0 ? (
              <UnavailableState>You have not enrolled in a course yet. Explore the academies to get started.</UnavailableState>
            ) : (
              <p className="leading-7 text-slate-600">
                You are enrolled in {enrolledCourseCount} course{enrolledCourseCount === 1 ? "" : "s"}.
                Use the academy links below to continue learning.
              </p>
            )}
          </DashboardPanel>
          <DashboardPanel title="Learning progress" eyebrow="Keep going">
            {learningError || missingLearningTables ? (
              <UnavailableState>Your saved progress could not be loaded.</UnavailableState>
            ) : (
              <p className="leading-7 text-slate-600">
                {completedLessons} lesson{completedLessons === 1 ? "" : "s"} completed.
                Your progress history contains only saved records.
              </p>
            )}
          </DashboardPanel>
          <DashboardPanel title="Completed lessons" eyebrow="Milestones">
            {learningError || missingLearningTables ? (
              <UnavailableState>Lesson completion totals are unavailable.</UnavailableState>
            ) : completedLessons === 0 ? (
              <UnavailableState>Completed lessons will appear here after you save your first completion.</UnavailableState>
            ) : (
              <p className="leading-7 text-slate-600">Your saved records show {completedLessons} completed lesson{completedLessons === 1 ? "" : "s"}.</p>
            )}
          </DashboardPanel>
          <DashboardPanel
            title="Recent learning activities"
            eyebrow="Your activity"
          >
            {learningError || missingLearningTables ? (
              <UnavailableState>Recent learning activity is unavailable.</UnavailableState>
            ) : recentActivities.length === 0 ? (
              <UnavailableState>No learning activity has been saved yet.</UnavailableState>
            ) : (
              <ul className="divide-y divide-slate-100">
                {recentActivities.map((activity, index) => (
                  <li key={`${activity.label}-${activity.date}-${index}`} className="flex items-center justify-between gap-3 py-3">
                    <span className="font-medium">{activity.label}</span>
                    <time className="text-xs text-slate-500">
                      {new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(activity.date!))}
                    </time>
                  </li>
                ))}
              </ul>
            )}
          </DashboardPanel>
          <DashboardPanel title="Achievements" eyebrow="Recognition">
            {learningError || missingLearningTables ? (
              <UnavailableState>Achievement milestones are unavailable.</UnavailableState>
            ) : completedLessons > 0 ? (
              <div className="flex flex-wrap gap-3">
                <span className="rounded-xl bg-[#E5F5F1] p-4 font-semibold text-[#087F72]">First lesson completed</span>
                {completedLessons >= 5 && <span className="rounded-xl bg-[#E5F5F1] p-4 font-semibold text-[#087F72]">Five lessons completed</span>}
              </div>
            ) : (
              <UnavailableState>Milestones appear after verified learning activity.</UnavailableState>
            )}
          </DashboardPanel>
          <DashboardPanel title="Quick navigation" eyebrow="Explore">
            <div className="grid gap-3">
              <AcademyLink
                href="/tourism"
                initial="T"
                title="Tourism Academy"
                detail="Tourism and hospitality pathways"
              />
              <AcademyLink
                href="/language"
                initial="L"
                title="Language Academy"
                detail="Local and international languages"
              />
              <AcademyLink
                href="/destinations"
                initial="D"
                title="Destination Academy"
                detail="Philippine places and culture"
              />
              <AcademyLink
                href="/simulation"
                initial="S"
                title="Simulation Center"
                detail="Tourism service scenarios"
              />
              <AcademyLink
                href="/assessment"
                initial="A"
                title="Assessment Center"
                detail="Timed quizzes and course tests"
              />
              <AcademyLink
                href="/progress"
                initial="P"
                title="Learning Progress"
                detail="Scores, history, and achievements"
              />
              {role === "admin" && (
                <AcademyLink
                  href="/admin"
                  initial="A"
                  title="Admin Dashboard"
                  detail="Authorized content and learner management"
                />
              )}
            </div>
          </DashboardPanel>
        </section>
      </div>
    </main>
  );
}

function ProfileField({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 border-b border-slate-100 pb-3 last:border-0 last:pb-0 sm:flex-row sm:justify-between sm:gap-4">
      <dt className="text-sm text-slate-500">{label}</dt>
      <dd className="break-all text-sm font-semibold text-[#102A43]">
        {value}
      </dd>
    </div>
  );
}

function OverviewCard({
  title,
  value,
  detail,
}: {
  title: string;
  value: string;
  detail: string;
}) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-sm font-semibold text-slate-600">{title}</h2>
      <p className="mt-3 text-3xl font-bold text-[#102A43]">{value}</p>
      <p className="mt-2 text-xs leading-5 text-slate-500">{detail}</p>
    </article>
  );
}

function DashboardPanel({
  title,
  eyebrow,
  children,
}: {
  title: string;
  eyebrow: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
      <p className="text-xs font-semibold uppercase tracking-widest text-[#087F72]">
        {eyebrow}
      </p>
      <h2 className="mt-2 text-xl font-bold">{title}</h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function UnavailableState({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-[#F5F7FA] p-5">
      <p className="font-semibold text-[#102A43]">Learning data not connected</p>
      <p className="mt-2 text-sm leading-6 text-slate-600">{children}</p>
    </div>
  );
}

function AcademyLink({
  href,
  initial,
  title,
  detail,
}: {
  href: string;
  initial: string;
  title: string;
  detail: string;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-4 rounded-2xl border border-slate-200 p-4 transition hover:border-[#087F72] hover:bg-[#E5F5F1]/60 focus-visible:outline-[#D6A64F]"
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E5F5F1] font-bold text-[#087F72]">
        {initial}
      </span>
      <span>
        <span className="block font-semibold text-[#102A43]">{title}</span>
        <span className="mt-1 block text-sm text-slate-600">{detail}</span>
      </span>
      <span aria-hidden="true" className="ml-auto text-[#087F72]">
        →
      </span>
    </Link>
  );
}