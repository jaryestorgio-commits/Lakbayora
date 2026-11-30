import type { Metadata } from "next";
import { PasswordResetForm } from "@/components/password-reset-form";

export const metadata: Metadata = {
  title: "Update password",
  description: "Choose a new password for your LAKBAYORA account.",
};

export default function UpdatePasswordPage() {
  return <PasswordResetForm mode="update" />;
}
