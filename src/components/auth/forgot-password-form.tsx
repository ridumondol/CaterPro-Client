"use client";

import { useState } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { clientEnv } from "@/lib/env";
import { forgotPasswordSchema } from "@/lib/validation";
import { toFieldErrors, readableAuthError } from "@/lib/form-errors";
import { Button, buttonStyles } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setErrors(toFieldErrors(parsed.error));
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const result = await authClient.requestPasswordReset({
        email: parsed.data.email,
        redirectTo: `${clientEnv.appUrl}/reset-password`,
      });
      if (result?.error) {
        setFormError(
          readableAuthError(result.error, "We could not process your request. Please try again."),
        );
        return;
      }
      setSubmitted(true);
    } catch {
      setFormError("Password reset email delivery is temporarily unavailable. Please try again later.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="space-y-5">
        <div role="status" className="rounded-xl border border-sage-200 bg-sage-50 px-4 py-4 text-sm leading-6 text-sage-800">
          If an account exists for that email address, password reset instructions have been sent. The link expires in one hour.
        </div>
        <Link href="/login" className={buttonStyles({ size: "lg", fullWidth: true })}>
          Return to sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {formError ? (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {formError}
        </p>
      ) : null}
      <Field label="Email address" htmlFor="forgot-email" error={errors.email} required>
        <Input
          id="forgot-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? "forgot-email-error" : undefined}
        />
      </Field>
      <Button type="submit" fullWidth size="lg" disabled={submitting}>
        {submitting ? <Spinner label="Sending reset link" /> : "Send reset link"}
      </Button>
      <p className="text-center text-sm text-ink-600">
        <Link href="/login" className="font-semibold text-brand-700 hover:underline">
          Back to sign in
        </Link>
      </p>
    </form>
  );
}
