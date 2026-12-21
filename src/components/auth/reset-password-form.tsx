"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { resetPasswordSchema } from "@/lib/validation";
import { toFieldErrors, readableAuthError } from "@/lib/form-errors";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";

interface ResetPasswordFormProps {
  token: string | null;
  callbackError: string | null;
}

export function ResetPasswordForm({ token, callbackError }: ResetPasswordFormProps) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  if (callbackError || !token) {
    return (
      <div className="space-y-5">
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-4 text-sm leading-6 text-red-700">
          This password reset link is invalid or has expired. Please request a new reset link.
        </div>
        <Link href="/forgot-password" className="block text-center text-sm font-semibold text-brand-700 hover:underline">
          Request a new reset link
        </Link>
      </div>
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    const parsed = resetPasswordSchema.safeParse({ password, confirmPassword });
    if (!parsed.success) {
      setErrors(toFieldErrors(parsed.error));
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const result = await authClient.resetPassword({
        newPassword: parsed.data.password,
        token: token ?? undefined,
      });
      if (result?.error) {
        setFormError(readableAuthError(result.error, "This reset link is invalid or has expired."));
        return;
      }
      setSuccess(true);
      window.setTimeout(() => router.replace("/login"), 1500);
    } catch {
      setFormError("We could not reset your password. Please request a new link.");
    } finally {
      setSubmitting(false);
    }
  }

  if (success) {
    return (
      <div role="status" className="space-y-5">
        <div className="rounded-xl border border-sage-200 bg-sage-50 px-4 py-4 text-sm leading-6 text-sage-800">
          Your password has been changed successfully. Redirecting you to sign in...
        </div>
        <Link href="/login" className="block text-center text-sm font-semibold text-brand-700 hover:underline">
          Sign in now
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
      <Field label="New password" htmlFor="reset-password" error={errors.password} hint="At least 8 characters, with a letter and a number." required>
        <div className="relative">
          <Input
            id="reset-password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Create a new password"
            invalid={Boolean(errors.password)}
            className="pr-11"
          />
          <button
            type="button"
            onClick={() => setShowPassword((visible) => !visible)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-500 hover:text-ink-800"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </Field>
      <Field label="Confirm new password" htmlFor="reset-confirm-password" error={errors.confirmPassword} required>
        <Input
          id="reset-confirm-password"
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          placeholder="Repeat your new password"
          invalid={Boolean(errors.confirmPassword)}
        />
      </Field>
      <Button type="submit" fullWidth size="lg" disabled={submitting}>
        {submitting ? <Spinner label="Updating password" /> : "Reset password"}
      </Button>
    </form>
  );
}
