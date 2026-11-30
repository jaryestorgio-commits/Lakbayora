import type { Metadata } from "next";
import { PasswordResetForm } from "@/components/password-reset-form";

export const metadata: Metadata = {
  title: "Reset password",
  description: "Request a secure password reset link for your LAKBAYORA account.",
};

export default function ForgotPasswordPage() {
  return <PasswordResetForm mode="request" />;
}
