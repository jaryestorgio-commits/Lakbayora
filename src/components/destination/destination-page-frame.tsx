import Link from "next/link";
import type { ReactNode } from "react";

export function DestinationPageFrame({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-screen bg-[#F5F7FA] text-[#102A43]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <Link href="/" className="text-2xl font-extrabold tracking-tight">
            LAKBAY<span className="text-[#087F72]">ORA</span>
          </Link>
          <nav aria-label="Destination and simulation academy" className="flex items-center gap-3 text-sm font-semibold sm:gap-6">
            <Link href="/destinations" className="hover:text-[#087F72]">Destinations</Link>
            <Link href="/simulation" className="hover:text-[#087F72]">Simulation</Link>
            <Link href="/dashboard" className="rounded-lg bg-[#087F72] px-4 py-2.5 text-white hover:bg-[#06685F]">Dashboard</Link>
          </nav>
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">{children}</div>
    </main>
  );
}

export function DestinationLoadingState({ label = "Loading Destination Academy..." }: { label?: string }) {
  return (
    <DestinationPageFrame>
      <div aria-live="polite" className="animate-pulse">
        <div className="h-9 w-72 rounded-lg bg-slate-200" />
        <div className="mt-4 h-5 max-w-xl rounded bg-slate-200" />
        <p className="mt-6 text-sm text-slate-500">{label}</p>
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((item) => <div key={item} className="h-52 rounded-2xl bg-slate-200" />)}
        </div>
      </div>
    </DestinationPageFrame>
  );
}

export function DestinationDataState({ title, message, tone = "empty" }: { title: string; message: string; tone?: "empty" | "error" }) {
  const isError = tone === "error";
  return (
    <section role={isError ? "alert" : "status"} className={`rounded-3xl border p-7 sm:p-9 ${isError ? "border-red-200 bg-red-50 text-red-900" : "border-slate-200 bg-white text-[#102A43]"}`}>
      <h2 className="text-xl font-bold">{title}</h2>
      <p className="mt-3 max-w-2xl leading-7">{message}</p>
    </section>
  );
}

export function isMissingDestinationTable(error: { code?: string } | null) {
  return error?.code === "PGRST205";
}
