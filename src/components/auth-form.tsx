"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

type AuthMode = "login" | "signup";

export function AuthForm({ mode }: { mode: AuthMode }) {
  const isSignup = mode === "signup";
  const router = useRouter();
  const searchParams = useSearchParams();
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState(() =>
    searchParams.get("error") === "callback"
      ? "Email confirmation could not be completed. Please try signing up again."
      : "",
  );
  const [successMessage, setSuccessMessage] = useState(() =>
    !isSignup && searchParams.get("passwordUpdated") === "1"
      ? "Your password has been updated. Please log in."
      : "",
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setErrorMessage("");
    setSuccessMessage("");

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    const password = String(formData.get("password") ?? "");
    const fullName = String(formData.get("fullName") ?? "").trim();
    const confirmPassword = String(formData.get("confirmPassword") ?? "");

    if (isSignup && fullName.length < 2) {
      setErrorMessage("Enter your full name (at least 2 characters).");
      setPending(false);
      return;
    }

    if (password.length < 8) {
      setErrorMessage("Your password must be at least 8 characters.");
      setPending(false);
      return;
    }

    if (isSignup && password !== confirmPassword) {
      setErrorMessage("Your passwords do not match.");
      setPending(false);
      return;
    }

    try {
      const supabase = createClient();
      const result = isSignup
        ? await supabase.auth.signUp({
            email,
            password,
            options: {
              data: { full_name: fullName },
              emailRedirectTo: `${window.location.origin}/auth/callback`,
            },
          })
        : await supabase.auth.signInWithPassword({ email, password });

      if (result.error) {
        setErrorMessage(
          isSignup
            ? "We couldn't create your account. Check your details and try again."
            : "Email or password is incorrect. Please try again.",
        );
        return;
      }

      if (isSignup && !result.data.session) {
        setSuccessMessage(
          "Check your email for a confirmation link to finish creating your account.",
        );
        return;
      }

      router.replace(isSignup ? "/" : "/dashboard");
      router.refresh();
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
          {isSignup ? "Create your account" : "Welcome back"}
        </p>
        <h1 className="mt-2 text-3xl font-bold">
          {isSignup ? "Start your journey" : "Log in to LAKBAYORA"}
        </h1>
        <p className="mt-3 leading-6 text-slate-600">
          {isSignup
            ? "One account to explore tourism, languages, and destinations."
            : "Continue exploring tourism, languages, and destinations."}
        </p>

        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          {isSignup && (
            <div>
              <label
                htmlFor="fullName"
                className="mb-2 block text-sm font-semibold"
              >
                Full name
              </label>
              <input
                id="fullName"
                name="fullName"
                type="text"
                autoComplete="name"
                required
                minLength={2}
                maxLength={100}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-[#087F72]"
              />
            </div>
          )}

          <div>
            <label htmlFor="email" className="mb-2 block text-sm font-semibold">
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

          <div>
            <label
              htmlFor="password"
              className="mb-2 block text-sm font-semibold"
            >
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete={isSignup ? "new-password" : "current-password"}
              required
              minLength={8}
              maxLength={128}
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-[#087F72]"
            />
          </div>

          {!isSignup && (
            <div className="-mt-2 text-right">
              <Link
                href="/forgot-password"
                className="text-sm font-semibold text-[#087F72] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
          )}

          {isSignup && (
            <div>
              <label
                htmlFor="confirmPassword"
                className="mb-2 block text-sm font-semibold"
              >
                Confirm password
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
          )}

          {errorMessage && (
            <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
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
              ? isSignup
                ? "Creating account..."
                : "Logging in..."
              : isSignup
                ? "Create account"
                : "Log in"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          {isSignup ? "Already have an account?" : "New to LAKBAYORA?"}{" "}
          <Link
            href={isSignup ? "/login" : "/signup"}
            className="font-semibold text-[#087F72] hover:underline"
          >
            {isSignup ? "Log in" : "Create an account"}
          </Link>
        </p>
      </section>
    </main>
  );
}
