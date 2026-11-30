"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Item = { id: string; title?: string; name?: string; status?: string; slug?: string; scenario_type?: string; category?: string };

type Props = {
  overview: Record<string, number>;
  learners: Array<{ id: string; full_name: string; email: string | null; role: string; created_at: string }>;
  activity: Array<{ learner_name: string | null; activity: string; occurred_at: string }>;
  tourismCourses: Item[];
  languageCourses: Item[];
  destinations: Item[];
  scenarios: Item[];
  assessments: Item[];
};

export function AdminDashboard({ overview, learners, activity, tourismCourses, languageCourses, destinations, scenarios, assessments }: Props) {
  const router = useRouter();
  const [tab, setTab] = useState("overview");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function setStatus(table: "tourism_courses" | "language_courses" | "destinations" | "tourism_scenarios" | "assessments", id: string, status: string) {
    setMessage("");
    setError("");
    const supabase = createClient();
    const { error: updateError } = await supabase.from(table).update({ status }).eq("id", id);
    if (updateError) setError(`Unable to update status: ${updateError.message}`);
    else { setMessage("Status updated successfully."); router.refresh(); }
  }

  const tabs = [
    ["overview", "Overview"],
    ["content", "Content"],
    ["learners", "Learners"],
  ] as const;

  return (
    <div>
      {message && <p role="status" className="mb-5 rounded-xl bg-[#E5F5F1] p-4 font-semibold text-[#087F72]">{message}</p>}
      {error && <p role="alert" className="mb-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      <div className="mb-6 flex gap-2 overflow-x-auto" aria-label="Admin sections">
        {tabs.map(([value, label]) => (
          <button key={value} type="button" aria-pressed={tab === value} onClick={() => setTab(value)} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${tab === value ? "bg-[#087F72] text-white" : "border border-slate-300 bg-white"}`}>{label}</button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="space-y-6">
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Learners", overview.learners],
              ["Tourism courses", overview.tourism_courses],
              ["Language courses", overview.language_courses],
              ["Lessons", (overview.tourism_lessons ?? 0) + (overview.language_lessons ?? 0)],
              ["Destinations", overview.destinations],
              ["Assessments", overview.assessments],
              ["Scenarios", overview.scenarios],
            ].map(([label, value]) => (
              <article key={String(label)} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-sm font-semibold text-slate-600">{label}</p>
                <p className="mt-3 text-3xl font-bold">{value}</p>
              </article>
            ))}
          </section>
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#087F72]">Recent learner activity</p>
            <h2 className="mt-2 text-xl font-bold">Verified activity</h2>
            {activity.length === 0 ? <p className="mt-5 rounded-2xl border border-dashed border-slate-300 p-5 text-slate-600">No learner activity has been recorded yet.</p> : (
              <ul className="mt-5 divide-y divide-slate-100">
                {activity.map((item, index) => (
                  <li key={`${item.activity}-${item.occurred_at}-${index}`} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div><p className="font-semibold">{item.learner_name || "Learner"}</p><p className="text-sm text-slate-600">{item.activity}</p></div>
                    <time className="text-xs text-slate-500">{new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.occurred_at))}</time>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {tab === "content" && (
        <div className="space-y-6">
          <AdminCreateDraft />
          <ContentList title="Tourism courses" items={tourismCourses} table="tourism_courses" onStatus={setStatus} />
          <ContentList title="Language courses" items={languageCourses} table="language_courses" onStatus={setStatus} />
          <ContentList title="Destinations" items={destinations} table="destinations" onStatus={setStatus} />
          <ContentList title="Simulation scenarios" items={scenarios} table="tourism_scenarios" onStatus={setStatus} />
          <ContentList title="Assessments" items={assessments} table="assessments" onStatus={setStatus} />
          <p className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-6 text-amber-900">
            Sprint 8 provides secure inventory, editing status controls, and RLS-protected administration. Detailed rich-text lesson editors and role assignment should be completed through Supabase-stored content in a follow-up rather than exposing service credentials.
          </p>
        </div>
      )}

      {tab === "learners" && (
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#087F72]">Learner directory</p>
          <h2 className="mt-2 text-xl font-bold">Profiles</h2>
          {learners.length === 0 ? <p className="mt-5 rounded-2xl border border-dashed border-slate-300 p-5 text-slate-600">No learner profiles found.</p> : (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-sm">
                <thead><tr className="border-b border-slate-200 text-slate-500"><th className="py-3 pr-4">Learner</th><th className="py-3 pr-4">Email</th><th className="py-3 pr-4">Role</th><th className="py-3">Member since</th></tr></thead>
                <tbody>
                  {learners.map((learner) => (
                    <tr key={learner.id} className="border-b border-slate-100 last:border-0">
                      <td className="py-4 pr-4 font-semibold">{learner.full_name || "Unnamed learner"}</td>
                      <td className="py-4 pr-4 text-slate-600">{learner.email || "Not provided"}</td>
                      <td className="py-4 pr-4 capitalize">{learner.role}</td>
                      <td className="py-4 text-slate-600">{new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(learner.created_at))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

function AdminCreateDraft() {
  const router = useRouter();
  const [contentType, setContentType] = useState("tourism_courses");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function createDraft(event: React.FormEvent) {
    event.preventDefault();
    setMessage("");
    setError("");
    const cleanTitle = title.trim();
    const cleanSlug = slug.trim().toLocaleLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    if (cleanTitle.length < 2 || cleanSlug.length < 2) {
      setError("Enter a title and valid slug.");
      return;
    }
    const supabase = createClient();
    let payload: Record<string, unknown>;
    if (contentType === "tourism_courses") payload = { title: cleanTitle, slug: cleanSlug, description: "", status: "draft" };
    else if (contentType === "language_courses") payload = { name: cleanTitle, slug: cleanSlug, native_name: cleanTitle, code: cleanSlug.slice(0, 10), description: "", status: "draft" };
    else if (contentType === "destinations") payload = { name: cleanTitle, slug: cleanSlug, location: "Location details pending", summary: "Summary pending", status: "draft" };
    else if (contentType === "tourism_scenarios") payload = { title: cleanTitle, slug: cleanSlug, scenario_type: "hotel_front_desk", summary: "Summary pending", steps: [], status: "draft" };
    else payload = { title: cleanTitle, slug: cleanSlug, category: "course", summary: "Summary pending", instructions: "Instructions pending", time_limit_seconds: 600, status: "draft" };

    const { error: createError } = await supabase.from(contentType).insert(payload);
    if (createError) setError(`Unable to create draft: ${createError.message}`);
    else {
      setMessage("Draft created successfully.");
      setTitle("");
      setSlug("");
      router.refresh();
    }
  }

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
      <p className="text-xs font-semibold uppercase tracking-widest text-[#087F72]">Create draft</p>
      <h2 className="mt-2 text-xl font-bold">Add content</h2>
      <form onSubmit={createDraft} className="mt-5 grid gap-4 md:grid-cols-[180px_1fr_1fr_auto] md:items-end">
        <label className="text-sm font-semibold">Content type
          <select value={contentType} onChange={(event) => setContentType(event.target.value)} className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5">
            <option value="tourism_courses">Tourism course</option>
            <option value="language_courses">Language course</option>
            <option value="destinations">Destination</option>
            <option value="tourism_scenarios">Simulation scenario</option>
            <option value="assessments">Assessment</option>
          </select>
        </label>
        <label className="text-sm font-semibold">Title or name
          <input value={title} onChange={(event) => setTitle(event.target.value)} required minLength={2} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5" />
        </label>
        <label className="text-sm font-semibold">Slug
          <input value={slug} onChange={(event) => setSlug(event.target.value)} required minLength={2} pattern="[A-Za-z0-9-]+" className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5" />
        </label>
        <button type="submit" className="rounded-lg bg-[#087F72] px-4 py-2.5 font-semibold text-white">Create draft</button>
      </form>
      {message && <p role="status" className="mt-4 text-sm font-semibold text-[#087F72]">{message}</p>}
      {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
    </section>
  );
}

function ContentList({
  title,
  items,
  table,
  onStatus,
}: {
  title: string;
  items: Item[];
  table: "tourism_courses" | "language_courses" | "destinations" | "tourism_scenarios" | "assessments";
  onStatus: (table: "tourism_courses" | "language_courses" | "destinations" | "tourism_scenarios" | "assessments", id: string, status: string) => Promise<void>;
}) {
  const router = useRouter();
  const [editingId, setEditingId] = useState("");
  const [editingValue, setEditingValue] = useState("");
  const [editError, setEditError] = useState("");

  async function saveEdit(id: string) {
    const value = editingValue.trim();
    setEditError("");
    if (value.length < 2) {
      setEditError("Enter at least two characters.");
      return;
    }
    const supabase = createClient();
    const labelColumn = table === "language_courses" || table === "destinations"
      ? "name"
      : "title";
    const { error } = await supabase.from(table).update({ [labelColumn]: value }).eq("id", id);
    if (error) setEditError(`Unable to save changes: ${error.message}`);
    else {
      setEditingId("");
      router.refresh();
    }
  }

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
      <h2 className="text-xl font-bold">{title}</h2>
      {editError && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">{editError}</p>}
      {items.length === 0 ? <p className="mt-5 rounded-2xl border border-dashed border-slate-300 p-5 text-slate-600">No {title.toLocaleLowerCase()} found.</p> : (
        <ul className="mt-5 divide-y divide-slate-100">
          {items.map((item) => (
            <li key={item.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 flex-1">
                {editingId === item.id ? (
                  <div className="flex max-w-md gap-2">
                    <input
                      value={editingValue}
                      onChange={(event) => setEditingValue(event.target.value)}
                      aria-label={`Edit ${title}`}
                      minLength={2}
                      className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#087F72]"
                    />
                    <button type="button" onClick={() => void saveEdit(item.id)} className="rounded-lg bg-[#087F72] px-3 py-2 text-xs font-semibold text-white">Save</button>
                    <button type="button" onClick={() => setEditingId("")} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold">Cancel</button>
                  </div>
                ) : (
                  <>
                    <p className="font-semibold">{item.title || item.name || item.slug}</p>
                    {item.slug && <p className="mt-1 text-xs text-slate-500">{item.slug}</p>}
                  </>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold capitalize">{item.status || "draft"}</span>
                {editingId !== item.id && <button type="button" onClick={() => { setEditingId(item.id); setEditingValue(item.title || item.name || ""); }} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold hover:border-[#087F72]">Edit</button>}
                {item.status !== "published" && <button type="button" onClick={() => void onStatus(table, item.id, "published")} className="rounded-lg bg-[#087F72] px-3 py-2 text-xs font-semibold text-white">Publish</button>}
                {item.status === "published" && <button type="button" onClick={() => { if (window.confirm("Archive this item?")) void onStatus(table, item.id, "archived"); }} className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700">Archive</button>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
