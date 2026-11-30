import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = {
  title: "Create an account",
  description: "Create a free LAKBAYORA account to save your learning progress.",
};

export default function SignupPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#F5F7FA] p-8 text-[#102A43]">
          Loading signup...
        </main>
      }
    >
      <AuthForm mode="signup" />
    </Suspense>
  );
}
