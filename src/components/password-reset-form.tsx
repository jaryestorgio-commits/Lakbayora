"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

export function PasswordResetForm({
  mode,
}: {
  mode: "request" | "update";
}) {
  const isUpdate = mode === "update";
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setErrorMessage("");
    setSuccessMessage("");

    const formData = new FormData(event.currentTarget);
    const supabase = createClient();

    try {
      if (isUpdate) {
        const password = String(formData.get("password") ?? "");
        const confirmPassword = String(formData.get("confirmPassword") ?? "");

        if (password.length < 8) {
          setErrorMessage("Your password must be at least 8 characters.");
          return;
        }

        if (password !== confirmPassword) {
          setErrorMessage("Your passwords do not match.");
          return;
        }

        const { error } = await supabase.auth.updateUser({ password });
        if (error) {
          setErrorMessage(
            "We couldn't update your password. Request a new reset link and try again.",
          );
          return;
        }

        router.replace("/login?passwordUpdated=1");
        router.refresh();
        return;
      }

      const email = String(formData.get("email") ?? "").trim().toLowerCase();
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/callback?next=/update-password`,
      });

      if (error) {
        setErrorMessage("We couldn't send a reset link. Please try again.");
        return;
      }

      setSuccessMessage(
        "If an account exists for that email, a password reset link is on its way.",
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F5F7FA] px-5 py-12 text-[#102A43]">
      <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-lg sm:p-9">
        <Link
          href="/"
          className="text-xl font-extrabold tracking-tight"
          aria-label="LAKBAYORA home"
        >
          LAKBAY<span className="text-[#087F72]">ORA</span>
        </Link>

        <p className="mt-8 text-sm font-semibold uppercase tracking-widest text-[#087F72]">
          Account recovery
        </p>
        <h1 className="mt-2 text-3xl font-bold">
          {isUpdate ? "Choose a new password" : "Reset your password"}
        </h1>
        <p className="mt-3 leading-6 text-slate-600">
          {isUpdate
            ? "Enter a new password for your LAKBAYORA account."
            : "Enter your account email and we’ll send you a secure password reset link."}
        </p>

        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          {isUpdate ? (
            <>
              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-semibold"
                >
                  New password
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  maxLength={128}
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-[#087F72]"
                />
              </div>
              <div>
                <label
                  htmlFor="confirmPassword"
                  className="mb-2 block text-sm font-semibold"
                >
                  Confirm new password
                </label>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  maxLength={128}
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-[#087F72]"
                />
              </div>
            </>
          ) : (
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-semibold"
              >
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-[#087F72]"
              />
            </div>
          )}

          {errorMessage && (
            <p
              role="alert"
              className="rounded-xl bg-red-50 p-3 text-sm text-red-700"
            >
              {errorMessage}
            </p>
          )}
          {successMessage && (
            <p
              role="status"
              className="rounded-xl bg-[#E5F5F1] p-3 text-sm text-[#102A43]"
            >
              {successMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-xl bg-[#087F72] px-5 py-3.5 font-semibold text-white transition hover:bg-[#06685F] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending
              ? "Please wait..."
              : isUpdate
                ? "Update password"
                : "Send reset link"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Remembered it?{" "}
          <Link
            href="/login"
            className="font-semibold text-[#087F72] hover:underline"
          >
            Back to login
          </Link>
        </p>
      </section>
    </main>
  );
}
