import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth-shell";
import { RegisterForm } from "@/components/auth/register-form";
import { Spinner } from "@/components/ui/spinner";

export const metadata: Metadata = {
  title: "Create Account",
  description: "Create your CaterPro customer account.",
};

export default function RegisterPage() {
  return (
    <AuthShell title="Create your account" description="Join CaterPro to explore packages and manage your event requests.">
      <Suspense fallback={<div className="flex min-h-64 items-center justify-center"><Spinner label="Loading registration form" className="text-brand-700" /></div>}>
        <RegisterForm />
      </Suspense>
    </AuthShell>
  );
}
