"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function EnrollmentButton({
  courseId,
  initiallyEnrolled,
  isAuthenticated,
}: {
  courseId: string;
  initiallyEnrolled: boolean;
  isAuthenticated: boolean;
}) {
  const router = useRouter();
  const [enrolled, setEnrolled] = useState(initiallyEnrolled);
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  if (!isAuthenticated) {
    return (
      <div>
        <p className="text-sm text-slate-600">Log in to enroll and track lessons.</p>
        <div className="mt-3 flex flex-wrap gap-3">
          <Link
            href="/login"
            className="rounded-xl bg-[#087F72] px-5 py-3 font-semibold text-white hover:bg-[#06685F]"
          >
            Log in to enroll
          </Link>
          <Link
            href="/signup"
            className="rounded-xl border border-slate-300 px-5 py-3 font-semibold hover:border-[#087F72] hover:text-[#087F72]"
          >
            Create account
          </Link>
        </div>
      </div>
    );
  }

  async function enroll() {
    setPending(true);
    setErrorMessage("");

    try {
      const supabase = createClient();
      const { data, error: userError } = await supabase.auth.getUser();
      if (userError || !data.user) {
        setErrorMessage("Your session expired. Log in again to enroll.");
        return;
      }

      const { error } = await supabase
        .from("tourism_enrollments")
        .insert({ course_id: courseId, user_id: data.user.id });

      if (error?.code === "23505") {
        setEnrolled(true);
        router.refresh();
        return;
      }
      if (error) {
        setErrorMessage(
          error.code === "PGRST205"
            ? "Enrollment storage is not available. Apply the Tourism Academy migration."
            : "Enrollment could not be saved. Check your connection and try again.",
        );
        return;
      }

      setEnrolled(true);
      router.refresh();
    } catch {
      setErrorMessage("Enrollment could not be saved. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={enroll}
        disabled={enrolled || pending}
        className="rounded-xl bg-[#087F72] px-5 py-3 font-semibold text-white transition hover:bg-[#06685F] disabled:cursor-not-allowed disabled:opacity-65"
      >
        {pending ? "Enrolling..." : enrolled ? "Enrolled" : "Enroll in course"}
      </button>
      {enrolled && (
        <p role="status" className="mt-2 text-sm font-medium text-[#087F72]">
          You’re enrolled. Course lessons are now available.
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
