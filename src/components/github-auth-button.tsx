"use client";

import { useEffect, useState } from "react";
import { SocialAuthButton } from "./google-auth-button";

interface GitHubAuthButtonProps {
  mode: "login" | "signup";
}

export function GitHubAuthButton({ mode }: GitHubAuthButtonProps) {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/providers", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { github?: boolean } | null) => {
        if (active) setEnabled(Boolean(data?.github));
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
      provider="github"
      mode={mode}
      label="GitHub"
      icon={
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true" fill="currentColor">
          <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C-4.422 18.07 2.182 17.77 2.182 17.77c3.057.376 4.665.916 4.665.916 4.17 6.18 9.714 4.4 11.004 3.392.252-.436.584-1.13.977-1.52-2.641-.565-5.425-1.33-5.425-6.34 0-1.4.5-2.41 1.32-3.26-.13-.33-.58-1.63 0-3.4 0 0 1.05-.34 3.45 4.08 2.94 1.03 4.49.97 6.04.97 1.55 0 3.1-.07 4.49-.97 2.4-4.42 3.42-4.08 3.42-4.08.58 1.76.13 3.07 0 3.4.82.85 1.32 1.86 1.32 3.26 0 5.01-2.78 5.77-5.43 6.34.44.4.84 1.21.84 2.23 0 1.65-.01 2.98-.01 3.38 0 .32.22.69.83.57 4.76-1.59 8.21-6.08 8.21-11.386 0-6.627-5.374-12-12-12" />
        </svg>
      }
    />
  );
}
