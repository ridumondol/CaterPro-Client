import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth-shell";
import { LoginForm } from "@/components/auth/login-form";
import { Spinner } from "@/components/ui/spinner";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to your CaterPro account.",
};

export default function LoginPage() {
  return (
    <AuthShell title="Welcome back" description="Sign in to manage your bookings, packages, and events.">
      <Suspense fallback={<div className="flex min-h-64 items-center justify-center"><Spinner label="Loading sign in form" className="text-brand-700" /></div>}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
