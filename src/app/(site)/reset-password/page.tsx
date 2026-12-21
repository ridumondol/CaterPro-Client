import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth-shell";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { Spinner } from "@/components/ui/spinner";

export const metadata: Metadata = {
  title: "Reset Password",
  description: "Set a new password for your CaterPro account.",
};

interface ResetPasswordPageProps {
  searchParams: Promise<{ token?: string; error?: string }>;
}

async function ResetPasswordContent({ searchParams }: ResetPasswordPageProps) {
  const params = await searchParams;
  return (
    <ResetPasswordForm
      token={typeof params.token === "string" ? params.token : null}
      callbackError={typeof params.error === "string" ? params.error : null}
    />
  );
}

export default function ResetPasswordPage(props: ResetPasswordPageProps) {
  return (
    <AuthShell title="Reset your password" description="Choose a strong new password for your CaterPro account.">
      <Suspense fallback={<div className="flex min-h-64 items-center justify-center"><Spinner label="Loading password reset" /></div>}>
        <ResetPasswordContent searchParams={props.searchParams} />
      </Suspense>
    </AuthShell>
  );
}
