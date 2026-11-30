import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AdminDashboard } from "@/components/admin/admin-dashboard";

export const metadata: Metadata = {
  title: "Admin dashboard",
  description: "Authorized LAKBAYORA content and learner administration.",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <Suspense fallback={
      <main className="min-h-screen bg-[#F5F7FA] px-6 py-10 text-[#102A43]">
        <div className="mx-auto max-w-7xl animate-pulse"><div className="h-10 w-64 rounded bg-slate-200" /><div className="mt-6 h-64 rounded-3xl bg-slate-200" /></div>
      </main>
    }>
      <AdminContent />
    </Suspense>
  );
}

async function AdminContent() {
  const supabase = await createClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError && authError.name !== "AuthSessionMissingError") notFound();
  if (!authData.user) redirect("/login");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", authData.user.id)
    .maybeSingle();
  if (profileError) notFound();
  if (profile?.role !== "admin") notFound();

  const [
    overviewResult,
    learnersResult,
    activityResult,
    tourismResult,
    languageResult,
    destinationResult,
    scenarioResult,
    assessmentResult,
  ] = await Promise.all([
    supabase.rpc("admin_dashboard_overview"),
    supabase.rpc("admin_list_learners"),
    supabase.rpc("admin_recent_activity", { p_limit: 25 }),
    supabase.from("tourism_courses").select("id, title, slug, status").order("title"),
    supabase.from("language_courses").select("id, name, slug, status").order("name"),
    supabase.from("destinations").select("id, name, slug, status").order("name"),
    supabase.from("tourism_scenarios").select("id, title, slug, status, scenario_type").order("title"),
    supabase.from("assessments").select("id, title, slug, status, category").order("title"),
  ]);

  const errors = [
    overviewResult.error,
    learnersResult.error,
    activityResult.error,
    tourismResult.error,
    languageResult.error,
    destinationResult.error,
    scenarioResult.error,
    assessmentResult.error,
  ];
  if (errors.some(Boolean)) {
    return (
      <main className="min-h-screen bg-[#F5F7FA] px-4 py-10 text-[#102A43]">
        <section role="alert" className="mx-auto max-w-3xl rounded-3xl border border-red-200 bg-red-50 p-7 text-red-900">
          <h1 className="text-xl font-bold">Unable to load admin data</h1>
          <p className="mt-3 leading-7">Supabase rejected or failed one or more secure admin queries. Confirm the Sprint 8 migration is applied and your account has the admin role.</p>
          <Link href="/dashboard" className="mt-5 inline-flex rounded-lg bg-[#087F72] px-4 py-2 font-semibold text-white">Back to dashboard</Link>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F5F7FA] text-[#102A43]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <Link href="/" className="text-2xl font-extrabold tracking-tight">LAKBAY<span className="text-[#087F72]">ORA</span></Link>
          <nav aria-label="Admin dashboard" className="flex items-center gap-3 text-sm font-semibold sm:gap-6">
            <Link href="/" className="hover:text-[#087F72]">Public site</Link>
            <Link href="/dashboard" className="rounded-lg bg-[#087F72] px-4 py-2.5 text-white">Learner dashboard</Link>
          </nav>
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <p className="text-sm font-semibold uppercase tracking-widest text-[#087F72]">Administration</p>
        <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">LAKBAYORA Admin Dashboard</h1>
        <div className="mt-7">
          <AdminDashboard
            overview={(overviewResult.data as Record<string, number>) ?? {}}
            learners={(learnersResult.data as Array<{ id: string; full_name: string; email: string | null; role: string; created_at: string }>) ?? []}
            activity={(activityResult.data as Array<{ learner_name: string | null; activity: string; occurred_at: string }>) ?? []}
            tourismCourses={(tourismResult.data ?? []) as Array<{ id: string; title: string; slug: string; status: string }>}
            languageCourses={(languageResult.data ?? []) as Array<{ id: string; name: string; slug: string; status: string }>}
            destinations={(destinationResult.data ?? []) as Array<{ id: string; name: string; slug: string; status: string }>}
            scenarios={(scenarioResult.data ?? []) as Array<{ id: string; title: string; slug: string; status: string; scenario_type: string }>}
            assessments={(assessmentResult.data ?? []) as Array<{ id: string; title: string; slug: string; status: string; category: string }>}
          />
        </div>
      </div>
    </main>
  );
}
