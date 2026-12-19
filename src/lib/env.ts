const DISALLOWED_PROD_HOSTS = new Set(["localhost", "127.0.0.1", "0.0.0.0", "::1"]);

function isLocalHost(hostname: string): boolean {
  const normalized = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  return DISALLOWED_PROD_HOSTS.has(normalized);
}

function readPublicUrl(name: string, rawValue: string | undefined, devDefault: string): string {
  const trimmed = rawValue?.trim() ?? "";

  if (process.env.NODE_ENV !== "production") {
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

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(`Invalid production environment variable (must use http or https): ${name}`);
  }

  if (isLocalHost(parsed.hostname)) {
    throw new Error(`Production environment variable ${name} must not point to localhost or a loopback address`);
  }

  return trimmed.replace(/\/+$/, "");
}

export const clientEnv = {
  appUrl: readPublicUrl("NEXT_PUBLIC_APP_URL", process.env.NEXT_PUBLIC_APP_URL, "http://localhost:3000"),
  apiUrl: readPublicUrl("NEXT_PUBLIC_API_URL", process.env.NEXT_PUBLIC_API_URL, "http://localhost:5000/api/v1"),
};
