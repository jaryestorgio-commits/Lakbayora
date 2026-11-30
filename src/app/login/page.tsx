import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = {
  title: "Log in",
  description: "Log in to your LAKBAYORA learning account.",
};

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#F5F7FA] p-8 text-[#102A43]">
          Loading login...
        </main>
      }
    >
      <AuthForm mode="login" />
    </Suspense>
  );
}
