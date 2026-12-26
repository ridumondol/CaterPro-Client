import { isLoopbackHost } from "./mongo-host.ts";

export function isLocalBuildEnvironment(env: NodeJS.ProcessEnv = process.env): boolean {
  return (
    env.NODE_ENV === "production" &&
    env.NEXT_PHASE === "phase-production-build" &&
    env.VERCEL !== "1"
  );
}

export function readPublicUrl(
  name: string,
  rawValue: string | undefined,
  devDefault: string,
  env: NodeJS.ProcessEnv = process.env,
): string {
  const trimmed = rawValue?.trim() ?? "";

  if (env.NODE_ENV !== "production") {
    return trimmed || devDefault;
  }

  if (isLocalBuildEnvironment(env)) {
    return trimmed || devDefault;
  }

  if (!trimmed) {
    throw new Error(`Missing required production environment variable: ${name}`);
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(`Invalid production environment variable (must be an absolute URL): ${name}`);
  }

  if (parsed.protocol !== "https:") {
    throw new Error(`Invalid production environment variable (must use https): ${name}`);
  }

  if (
    parsed.username ||
    parsed.password ||
    parsed.search ||
    parsed.hash ||
    (name === "NEXT_PUBLIC_APP_URL" && parsed.pathname !== "/")
  ) {
    throw new Error(`Invalid production environment variable (must be a public URL): ${name}`);
  }

  if (isLoopbackHost(parsed.hostname)) {
    throw new Error(`Production environment variable ${name} must not point to localhost or a loopback address`);
  }

  return trimmed.replace(/\/+$/, "");
}

export const clientEnv = {
  appUrl: readPublicUrl("NEXT_PUBLIC_APP_URL", process.env.NEXT_PUBLIC_APP_URL, "http://localhost:3000"),
  apiUrl: readPublicUrl("NEXT_PUBLIC_API_URL", process.env.NEXT_PUBLIC_API_URL, "http://localhost:5000/api/v1"),
};
