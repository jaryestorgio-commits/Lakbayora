"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function LessonCompletionButton({ lessonId, initiallyCompleted }: { lessonId: string; initiallyCompleted: boolean }) {
  const router = useRouter();
  const [completed, setCompleted] = useState(initiallyCompleted);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function saveCompleted() {
    setPending(true);
    setError("");
    const supabase = createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) { setError("Please log in again to save progress."); setPending(false); return; }
    const { error: saveError } = await supabase.from("language_lesson_progress").upsert(
      { user_id: auth.user.id, lesson_id: lessonId, completed: true },
      { onConflict: "user_id,lesson_id" },
    );
    if (saveError) setError("Unable to save lesson completion.");
    else { setCompleted(true); router.refresh(); }
    setPending(false);
  }

  return (
    <div>
      <button type="button" onClick={saveCompleted} disabled={completed || pending} className="rounded-lg bg-[#087F72] px-5 py-3 font-semibold text-white disabled:cursor-default disabled:bg-slate-300">
        {completed ? "Completed" : pending ? "Saving..." : "Mark lesson complete"}
      </button>
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
    </div>
  );
}
