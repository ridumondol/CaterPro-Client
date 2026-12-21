"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { resolveDashboardPath } from "@/lib/dashboard";
import { getAccessToken } from "@/lib/api";
import { normalizeRole } from "@/lib/roles";
import { loginSchema } from "@/lib/validation";
import { toFieldErrors, readableAuthError } from "@/lib/form-errors";
import { GoogleAuthButton } from "@/components/google-auth-button";
import { GitHubAuthButton } from "@/components/github-auth-button";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";

export function LoginForm() {
  const searchParams = useSearchParams();
  const { data, isPending } = authClient.useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sessionWaitTimedOut, setSessionWaitTimedOut] = useState(false);
  const navigationStarted = useRef(false);

  const requestedNext = searchParams.get("next");
  const nextPath =
    requestedNext?.startsWith("/") && !requestedNext.startsWith("//")
      ? requestedNext
      : null;

  useEffect(() => {
    if (!isPending) return;
    const timeout = window.setTimeout(() => setSessionWaitTimedOut(true), 12_000);
    return () => window.clearTimeout(timeout);
  }, [isPending]);

  useEffect(() => {
    if (isPending || !data?.session || navigationStarted.current) return;
    let active = true;
    const sessionRole = normalizeRole(data.user.role);
    resolveDashboardPath(sessionRole ?? "customer").then((path) => {
      if (!active) return;
      navigationStarted.current = true;
      if (nextPath?.startsWith("/dashboard/")) {
        const requestedRole = normalizeRole(nextPath.split("/")[2]);
        const destination = requestedRole === sessionRole ? nextPath : path;
        window.location.replace(destination);
        return;
      }
      window.location.replace(nextPath || path);
    });
    return () => {
      active = false;
    };
  }, [data?.session, data?.user?.role, isPending, nextPath]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setErrors(toFieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const result = await Promise.race([
        authClient.signIn.email({
          email: parsed.data.email,
          password: parsed.data.password,
        }),
        new Promise<never>((_, reject) =>
          window.setTimeout(() => reject(new Error("Sign-in timed out")), 15_000),
        ),
      ]);

      if (result?.error) {
        setFormError(readableAuthError(result.error, "Sign in failed. Please try again."));
        return;
      }

      let role: "customer" | "manager" | "admin" = "customer";
      let sessionRole: "customer" | "manager" | "admin" | null = null;
      for (let attempt = 0; attempt < 3 && !sessionRole; attempt += 1) {
        const session = await Promise.race([
          authClient.getSession(),
          new Promise<never>((_, reject) =>
            window.setTimeout(() => reject(new Error("Session refresh timed out")), 10_000),
          ),
        ]);
        sessionRole = normalizeRole(session.data?.user?.role);
        if (!sessionRole && attempt < 2) {
          await new Promise((resolve) => window.setTimeout(resolve, 300));
        }
      }
      if (sessionRole) role = sessionRole;

      const token = await getAccessToken();
      if (!token) {
        setFormError("Sign-in succeeded, but the session could not be prepared. Please try again.");
        return;
      }

      const destination = await resolveDashboardPath(role);
      const canUseNext =
        !nextPath?.startsWith("/dashboard/") ||
        normalizeRole(nextPath.split("/")[2]) === role;
      const destinationUrl = canUseNext ? nextPath || destination : destination;
      toast.success("Welcome back to CaterPro.");
      navigationStarted.current = true;
      window.location.replace(destinationUrl);
    } catch {
      setFormError("Sign in timed out or the server was unavailable. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if ((isPending && !sessionWaitTimedOut) || data?.session) {
    return <div className="flex min-h-64 items-center justify-center"><Spinner label="Checking your session" className="text-brand-700" /></div>;
  }

  return (
    <>
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {formError ? (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{formError}</p>
        ) : null}
        <Field label="Email address" htmlFor="login-email" error={errors.email} required>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "login-email-error" : undefined}
          />
        </Field>
        <div className="flex items-center justify-between">
          <label htmlFor="login-password" className="text-sm font-medium text-ink-800">
            Password <span aria-hidden="true" className="text-red-600">*</span>
          </label>
          <Link
            href="/forgot-password"
            className="text-sm font-semibold text-brand-700 hover:text-brand-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
          >
            Forgot password?
          </Link>
        </div>
        <Field htmlFor="login-password" error={errors.password} required>
          <div className="relative">
            <Input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              invalid={Boolean(errors.password)}
              className="pr-11"
              aria-describedby={errors.password ? "login-password-error" : undefined}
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
        <Button type="submit" fullWidth size="lg" disabled={submitting}>
          {submitting ? <Spinner label="Signing in" /> : "Sign in"}
        </Button>
      </form>

      <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-wider text-ink-400">
        <span className="h-px flex-1 bg-ink-100" />or<span className="h-px flex-1 bg-ink-100" />
      </div>

      <div className="space-y-3">
        <GoogleAuthButton mode="login" />
        <GitHubAuthButton mode="login" />
      </div>

      <p className="mt-8 text-center text-sm text-ink-600">
        New to CaterPro? <Link href="/register" className="font-semibold text-brand-700 hover:underline">Create an account</Link>
      </p>
    </>
  );
}
