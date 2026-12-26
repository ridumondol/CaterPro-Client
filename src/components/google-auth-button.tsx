"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { clientEnv } from "@/lib/env";
import { socialCallbackPath } from "@/lib/next-path";
import { Button } from "@/components/ui/button";

interface SocialAuthButtonProps {
  provider: "google" | "github";
  mode: "login" | "signup";
  label: string;
  icon: React.ReactNode;
  nextPath?: string | null;
}

export function SocialAuthButton({
  provider,
  mode,
  label,
  icon,
  nextPath,
}: SocialAuthButtonProps) {
  const [starting, setStarting] = useState(false);

  async function handleSocialSignIn() {
    if (starting) return;
    setStarting(true);
    try {
      const result = await Promise.race([
        authClient.signIn.social({
          provider,
          callbackURL: `${clientEnv.appUrl}${socialCallbackPath(nextPath)}`,
        }),
        new Promise<never>((_, reject) =>
          window.setTimeout(() => reject(new Error("Social sign-in timed out")), 15_000),
        ),
      ]);
      if (result?.error) {
        toast.error(result.error.message ?? `${label} sign-in could not be started.`);
      }
    } catch {
      toast.error(`${label} sign-in could not be started.`);
    } finally {
      setStarting(false);
    }
  }

  return (
    <Button
      variant="secondary"
      fullWidth
      onClick={handleSocialSignIn}
      disabled={starting}
      aria-label={`${mode === "login" ? "Sign in" : "Sign up"} with ${label}`}
    >
      {starting ? (
        <span className="flex items-center gap-2">
          <span className="relative h-4 w-4">
            <span className="animate-spin absolute h-full w-full rounded-full border-2 border-current"></span>
          </span>
          {label}
        </span>
      ) : (
        <span className="flex items-center gap-2">
          {icon}
          <span>{label}</span>
        </span>
      )}
    </Button>
  );
}

interface GoogleAuthButtonProps {
  mode: "login" | "signup";
  nextPath?: string | null;
}

export function GoogleAuthButton({ mode, nextPath }: GoogleAuthButtonProps) {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/providers", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { google?: boolean } | null) => {
        if (active) setEnabled(Boolean(data?.google));
      })
      .catch(() => {
        if (active) setEnabled(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (!enabled) return null;

  return (
    <SocialAuthButton
      provider="google"
      mode={mode}
      label="Google"
      nextPath={nextPath}
      icon={
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
          <path fill="#4285F4" d="M22.6 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.9a5 5 0 0 1-2.2 3.3v2.7h3.5c2.1-1.9 3.4-4.8 3.4-7.9Z" />
          <path fill="#34A853" d="M12 23c2.9 0 5.4-1 7.2-2.6l-3.5-2.7c-1 .7-2.2 1.1-3.7 1.1-2.8 0-5.2-1.9-6.1-4.5H2.3v2.8A11 11 0 0 0 12 23Z" />
          <path fill="#FBBC05" d="M5.9 14.3a6.6 6.6 0 0 1 0-4.2V7.3H2.3a11 11 0 0 0 0 9.8l3.6-2.8Z" />
          <path fill="#EA4335" d="M12 5.4c1.6 0 3 .6 4.1 1.6l3.1-3.1A10.8 10.8 0 0 0 12 1 11 11 0 0 0 2.3 7.3l3.6 2.8C6.8 7.3 9.2 5.4 12 5.4Z" />
        </svg>
      }
    />
  );
}
