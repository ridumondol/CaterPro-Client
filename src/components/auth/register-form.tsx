"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { resolvePostAuthPath, sanitizeNextPath } from "@/lib/next-path";
import { dashboardPathForRole, normalizeRole } from "@/lib/roles";
import {
  getRegisteredUserId,
  isAuthenticatedRegistrationSession,
  REGISTRATION_NOT_VERIFIED_MESSAGE,
} from "@/lib/registration";
import { signupSchema } from "@/lib/validation";
import { toFieldErrors, readableAuthError } from "@/lib/form-errors";
import { GoogleAuthButton } from "@/components/google-auth-button";
import { GitHubAuthButton } from "@/components/github-auth-button";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";

type FieldName = "name" | "email" | "phone" | "password" | "confirmPassword";

const emptyValues: Record<FieldName, string> = {
  name: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
};

export function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = sanitizeNextPath(searchParams.get("next"));
  const { data, isPending } = authClient.useSession();
  const [values, setValues] = useState(emptyValues);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [registrationVerificationFailed, setRegistrationVerificationFailed] = useState(false);

  useEffect(() => {
    if (isPending || !data?.session || registrationVerificationFailed) return;
    const role = normalizeRole(data.user.role) ?? "customer";
    router.replace(
      resolvePostAuthPath({
        nextPath,
        role,
        dashboardPath: dashboardPathForRole(role),
      }),
    );
  }, [data?.session, data?.user?.role, isPending, nextPath, registrationVerificationFailed, router]);

  function setField(name: FieldName, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    const parsed = signupSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(toFieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setSubmitting(true);
    setRegistrationVerificationFailed(true);
    try {
      const result = await Promise.race([
        authClient.signUp.email({
          name: parsed.data.name,
          email: parsed.data.email,
          password: parsed.data.password,
          ...(parsed.data.phone ? { phone: parsed.data.phone } : {}),
        }),
        new Promise<never>((_, reject) =>
          window.setTimeout(() => reject(new Error("Registration timed out")), 15_000),
        ),
      ]);

      if (result?.error) {
        setFormError(readableAuthError(result.error, "Registration failed. Please try again."));
        return;
      }

      const userId = getRegisteredUserId(result);
      if (!userId) {
        setFormError(REGISTRATION_NOT_VERIFIED_MESSAGE);
        return;
      }

      let sessionResult: unknown = null;
      try {
        sessionResult = await Promise.race([
          authClient.getSession(),
          new Promise<never>((_, reject) =>
            window.setTimeout(() => reject(new Error("Session verification timed out")), 10_000),
          ),
        ]);
      } catch {
        sessionResult = null;
      }

      if (!isAuthenticatedRegistrationSession(sessionResult, userId)) {
        setFormError(REGISTRATION_NOT_VERIFIED_MESSAGE);
        return;
      }

      setRegistrationVerificationFailed(false);
      toast.success("Your customer account is ready.");
      router.replace(
        resolvePostAuthPath({
          nextPath,
          role: "customer",
          dashboardPath: dashboardPathForRole("customer"),
        }),
      );
      router.refresh();
    } catch {
      setFormError("Registration timed out or the server was unavailable. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!registrationVerificationFailed && (isPending || data?.session)) {
    return <div className="flex min-h-64 items-center justify-center"><Spinner label="Checking your session" className="text-brand-700" /></div>;
  }

  return (
    <>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError ? (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{formError}</p>
        ) : null}
        <Field label="Full name" htmlFor="register-name" error={errors.name} required>
          <Input id="register-name" autoComplete="name" value={values.name} onChange={(event) => setField("name", event.target.value)} placeholder="Your name" invalid={Boolean(errors.name)} />
        </Field>
        <Field label="Email address" htmlFor="register-email" error={errors.email} required>
          <Input id="register-email" type="email" autoComplete="email" value={values.email} onChange={(event) => setField("email", event.target.value)} placeholder="you@example.com" invalid={Boolean(errors.email)} />
        </Field>
        <Field label="Phone (optional)" htmlFor="register-phone" error={errors.phone}>
          <Input id="register-phone" type="tel" autoComplete="tel" value={values.phone} onChange={(event) => setField("phone", event.target.value)} placeholder="+880 1XXX XXXXXX" invalid={Boolean(errors.phone)} />
        </Field>
        <Field label="Password" htmlFor="register-password" error={errors.password} hint="At least 8 characters, with a letter and a number." required>
          <div className="relative">
            <Input id="register-password" type={showPassword ? "text" : "password"} autoComplete="new-password" value={values.password} onChange={(event) => setField("password", event.target.value)} placeholder="Create a password" invalid={Boolean(errors.password)} className="pr-11" />
            <button type="button" onClick={() => setShowPassword((visible) => !visible)} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-500 hover:text-ink-800" aria-label={showPassword ? "Hide password" : "Show password"}>
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </Field>
        <Field label="Confirm password" htmlFor="register-confirm" error={errors.confirmPassword} required>
          <Input id="register-confirm" type={showPassword ? "text" : "password"} autoComplete="new-password" value={values.confirmPassword} onChange={(event) => setField("confirmPassword", event.target.value)} placeholder="Repeat your password" invalid={Boolean(errors.confirmPassword)} />
        </Field>
        <p className="rounded-xl bg-sage-50 px-4 py-3 text-xs leading-5 text-sage-800">
          Public registration always creates a Customer account. Catering Manager and Admin roles are assigned through a controlled process.
        </p>
        <Button type="submit" fullWidth size="lg" disabled={submitting}>
          {submitting ? <Spinner label="Creating account" /> : "Create customer account"}
        </Button>
      </form>

      <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-wider text-ink-400">
        <span className="h-px flex-1 bg-ink-100" />or<span className="h-px flex-1 bg-ink-100" />
      </div>

      <div className="space-y-3">
        <GoogleAuthButton mode="signup" nextPath={nextPath} />
        <GitHubAuthButton mode="signup" nextPath={nextPath} />
      </div>

      <p className="mt-8 text-center text-sm text-ink-600">
        Already have an account? <Link href="/login" className="font-semibold text-brand-700 hover:underline">Sign in</Link>
      </p>
    </>
  );
}
