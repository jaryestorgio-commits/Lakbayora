import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AssessmentPlayer } from "@/components/assessment/assessment-player";
import { AssessmentFrame, AssessmentLoadingState, AssessmentDataState, isMissingAssessmentTable } from "@/components/assessment/assessment-frame";

type Props = { params: Promise<{ slug: string }> };

export const metadata: Metadata = {
  title: "Timed assessment",
  description: "Complete a timed LAKBAYORA assessment with server-validated scoring.",
};

export default function AssessmentDetailPage({ params }: Props) {
  return <Suspense fallback={<AssessmentLoadingState label="Loading assessment..." />}><AssessmentDetailContent params={params} /></Suspense>;
}

async function AssessmentDetailContent({ params }: Props) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: assessment, error } = await supabase
    .from("assessments")
    .select("id, title, slug, category, summary, instructions, time_limit_seconds")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  if (isMissingAssessmentTable(error)) return <AssessmentFrame><AssessmentDataState title="Assessment Center is not set up yet" message="Apply the Assessment Center migration before taking assessments." tone="error" /></AssessmentFrame>;
  if (error) return <AssessmentFrame><AssessmentDataState title="Unable to load assessment" message="Supabase returned an error. Please try again later." tone="error" /></AssessmentFrame>;
  if (!assessment) notFound();

  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) redirect("/login");

  const { data: questionData, error: questionError } = await supabase
    .from("assessment_questions")
    .select("id, prompt, question_type, options, position")
    .eq("assessment_id", assessment.id)
    .order("position");
  if (questionError) return <AssessmentFrame><AssessmentDataState title="Unable to load questions" message="The assessment questions could not be loaded." tone="error" /></AssessmentFrame>;

  const questions = (questionData ?? []).map((question) => ({
    ...question,
    options: Array.isArray(question.options) ? question.options as string[] : [],
  }));

  return (
    <AssessmentFrame>
      <Link href="/assessment" className="text-sm font-semibold text-[#087F72] hover:underline">← Assessment catalog</Link>
      <section className="mt-5 grid gap-6 lg:grid-cols-[1fr_18rem]">
        <div>
          <div className="rounded-3xl bg-[#102A43] p-6 text-white sm:p-8">
            <p className="text-sm font-semibold uppercase tracking-widest text-[#B9E6DC]">{assessment.category} assessment</p>
            <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl">{assessment.title}</h1>
            <p className="mt-4 max-w-3xl leading-7 text-slate-200">{assessment.summary}</p>
          </div>
          {questions.length === 0 ? (
            <div className="mt-6"><AssessmentDataState title="No questions available" message="This assessment has no published questions yet." /></div>
          ) : (
            <div className="mt-6"><AssessmentPlayer assessmentId={assessment.id} questions={questions} timeLimitSeconds={assessment.time_limit_seconds} /></div>
          )}
        </div>
        <aside className="h-fit rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-widest text-[#087F72]">Instructions</p>
          <p className="mt-3 leading-7 text-slate-600">{assessment.instructions}</p>
          <p className="mt-5 border-t border-slate-100 pt-4 text-sm font-semibold text-[#102A43]">Time limit: {Math.ceil(assessment.time_limit_seconds / 60)} minutes</p>
          <p className="mt-2 text-sm leading-6 text-slate-500">Correct answers remain hidden until you submit.</p>
        </aside>
      </section>
    </AssessmentFrame>
  );
}
