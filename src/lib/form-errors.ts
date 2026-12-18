import type { z } from "zod";

export function toFieldErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !errors[key]) {
      errors[key] = issue.message;
    }
  }
  return errors;
}

const authMessages: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "That email and password combination is not correct.",
  USER_ALREADY_EXISTS: "An account with this email already exists.",
  EMAIL_ALREADY_EXISTS: "An account with this email already exists.",
  PASSWORD_TOO_SHORT: "Password must be at least 8 characters.",
  INVALID_EMAIL: "Enter a valid email address.",
};

export function readableAuthError(error: unknown, fallback: string): string {
  if (!error || typeof error !== "object") return fallback;
  const candidate = error as { code?: unknown; message?: unknown; status?: unknown };
  if (typeof candidate.code === "string" && authMessages[candidate.code]) {
    return authMessages[candidate.code];
  }
  if (typeof candidate.message === "string" && candidate.message.trim()) {
    return candidate.message;
  }
  return fallback;
}
