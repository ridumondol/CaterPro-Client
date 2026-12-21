import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth-shell";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { Spinner } from "@/components/ui/spinner";

export const metadata: Metadata = {
  title: "Forgot Password",
  description: "Request a password reset for your CaterPro account.",
};

export default function ForgotPasswordPage() {
  return (
    <AuthShell title="Forgot your password?" description="Enter your email and we will send reset instructions if an account exists.">
      <Suspense fallback={<div className="flex min-h-64 items-center justify-center"><Spinner label="Loading password reset form" /></div>}>
        <ForgotPasswordForm />
      </Suspense>
    </AuthShell>
  );
}
