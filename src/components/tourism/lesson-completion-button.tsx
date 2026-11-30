"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function LessonCompletionButton({
  lessonId,
  initiallyCompleted,
}: {
  lessonId: string;
  initiallyCompleted: boolean;
}) {
  const router = useRouter();
  const [completed, setCompleted] = useState(initiallyCompleted);
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function markComplete() {
    setPending(true);
    setErrorMessage("");

    try {
      const supabase = createClient();
      const { data, error: userError } = await supabase.auth.getUser();
      if (userError || !data.user) {
        setErrorMessage("Your session expired. Log in again to save progress.");
        return;
      }

      const { data: existing, error: readError } = await supabase
        .from("tourism_lesson_progress")
        .select("completed")
        .eq("user_id", data.user.id)
        .eq("lesson_id", lessonId)
        .maybeSingle();

      if (readError) {
        setErrorMessage(
          readError.code === "PGRST205"
            ? "Lesson progress storage is not available. Apply the Tourism Academy migration."
            : "Your progress could not be loaded. Please try again.",
        );
        return;
      }

      if (existing?.completed) {
        setCompleted(true);
        return;
      }

      const result = existing
        ? await supabase
            .from("tourism_lesson_progress")
            .update({ completed: true })
            .eq("user_id", data.user.id)
            .eq("lesson_id", lessonId)
        : await supabase.from("tourism_lesson_progress").insert({
            user_id: data.user.id,
            lesson_id: lessonId,
            completed: true,
          });

      if (result.error) {
        setErrorMessage(
          result.error.code === "PGRST205"
            ? "Lesson progress storage is not available. Apply the Tourism Academy migration."
            : "Lesson completion could not be saved. Confirm that you are enrolled and try again.",
        );
        return;
      }

      setCompleted(true);
      router.refresh();
    } catch {
      setErrorMessage("Lesson completion could not be saved. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={markComplete}
        disabled={completed || pending}
        className="rounded-xl bg-[#087F72] px-5 py-3 font-semibold text-white transition hover:bg-[#06685F] disabled:cursor-not-allowed disabled:opacity-65"
      >
        {pending
          ? "Saving progress..."
          : completed
            ? "Lesson completed"
            : "Mark lesson complete"}
      </button>
      {completed && (
        <p role="status" className="mt-2 text-sm font-medium text-[#087F72]">
          Your completion is saved to your account.
        </p>
      )}
      {errorMessage && (
        <p role="alert" className="mt-3 max-w-md text-sm text-red-700">
          {errorMessage}
        </p>
      )}
    </div>
  );
}
