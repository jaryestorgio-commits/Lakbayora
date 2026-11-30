"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function EnrollmentButton({ courseId, initiallyEnrolled, isAuthenticated }: { courseId: string; initiallyEnrolled: boolean; isAuthenticated: boolean }) {
  const router = useRouter();
  const [enrolled, setEnrolled] = useState(initiallyEnrolled);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function enroll() {
    if (!isAuthenticated) { router.push("/login"); return; }
    setPending(true);
    setError("");
    const supabase = createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) { router.push("/login"); setPending(false); return; }
    const { error: enrollmentError } = await supabase.from("language_enrollments").insert({ user_id: auth.user.id, course_id: courseId });
    if (enrollmentError) setError("Unable to save enrollment. Please try again.");
    else { setEnrolled(true); router.refresh(); }
    setPending(false);
  }

  if (enrolled) return <p className="inline-flex rounded-lg bg-white/10 px-4 py-2.5 font-semibold text-[#B9E6DC]">Enrolled</p>;
  return (
    <div>
      <button type="button" onClick={enroll} disabled={pending} className="rounded-lg bg-[#087F72] px-5 py-3 font-semibold text-white hover:bg-[#06685F] disabled:opacity-60">
        {pending ? "Enrolling..." : isAuthenticated ? "Enroll in course" : "Log in to enroll"}
      </button>
      {error && <p role="alert" className="mt-3 text-sm text-red-200">{error}</p>}
    </div>
  );
}
