import type { Metadata } from "next";
import { AuthShell } from "@/components/auth-shell";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = {
  title: "Create Account",
  description: "Create your CaterPro customer account.",
};

export default function RegisterPage() {
  return (
    <AuthShell title="Create your account" description="Join CaterPro to explore packages and manage your event requests.">
      <RegisterForm />
    </AuthShell>
  );
}
