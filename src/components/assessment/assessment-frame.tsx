import Link from "next/link";
import type { ReactNode } from "react";

export function AssessmentFrame({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-screen bg-[#F5F7FA] text-[#102A43]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <Link href="/" className="text-2xl font-extrabold tracking-tight">LAKBAY<span className="text-[#087F72]">ORA</span></Link>
          <nav aria-label="Assessment Center" className="flex items-center gap-3 text-sm font-semibold sm:gap-6">
            <Link href="/assessment" className="hover:text-[#087F72]">Assessments</Link>
            <Link href="/progress" className="hover:text-[#087F72]">Progress</Link>
            <Link href="/dashboard" className="rounded-lg bg-[#087F72] px-4 py-2.5 text-white">Dashboard</Link>
          </nav>
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">{children}</div>
    </main>
  );
}

export function AssessmentLoadingState({ label = "Loading Assessment Center..." }: { label?: string }) {
  return (
    <AssessmentFrame>
      <div aria-live="polite" className="animate-pulse">
        <div className="h-9 w-72 rounded-lg bg-slate-200" />
        <div className="mt-4 h-5 max-w-xl rounded bg-slate-200" />
        <p className="mt-6 text-sm text-slate-500">{label}</p>
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((item) => <div key={item} className="h-52 rounded-2xl bg-slate-200" />)}
        </div>
      </div>
    </AssessmentFrame>
  );
}

export function AssessmentDataState({ title, message, tone = "empty" }: { title: string; message: string; tone?: "empty" | "error" }) {
  return (
    <section role={tone === "error" ? "alert" : "status"} className={`rounded-3xl border p-7 sm:p-9 ${tone === "error" ? "border-red-200 bg-red-50 text-red-900" : "border-slate-200 bg-white text-[#102A43]"}`}>
      <h2 className="text-xl font-bold">{title}</h2>
      <p className="mt-3 max-w-2xl leading-7">{message}</p>
    </section>
  );
}

export function isMissingAssessmentTable(error: { code?: string } | null) {
  return error?.code === "PGRST205";
}
