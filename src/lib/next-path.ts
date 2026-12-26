import { normalizeRole, type UserRole } from "./roles.ts";

export const DEFAULT_AUTH_CALLBACK = "/dashboard";

/**
 * Accepts only same-origin relative paths for post-auth redirects.
 * Rejects protocol-relative URLs, absolute URLs, backslashes, control
 * characters, and malformed percent-encoding.
 */
export function sanitizeNextPath(raw: string | null | undefined): string | null {
  if (typeof raw !== "string" || raw.length === 0 || raw.length > 2048) {
    return null;
  }
  if (/[\u0000-\u001f\u007f]/.test(raw)) return null;
  if (raw.includes("\\")) return null;
  if (!raw.startsWith("/") || raw.startsWith("//")) return null;

  let decoded: string;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    return null;
  }
  if (decoded.includes("\\") || decoded.startsWith("//")) return null;
  if (/[\u0000-\u001f\u007f]/.test(decoded)) return null;

  let parsed: URL;
  try {
    parsed = new URL(raw, "https://caterpro.invalid");
  } catch {
    return null;
  }
  if (parsed.origin !== "https://caterpro.invalid") return null;
  if (!parsed.pathname.startsWith("/") || parsed.pathname.startsWith("//")) {
    return null;
  }
  if (parsed.username || parsed.password) return null;

  return `${parsed.pathname}${parsed.search}${parsed.hash}`;
}

function pathnameOf(path: string): string {
  return path.split(/[?#]/, 1)[0] ?? "";
}

function decodedPathnameOf(path: string): string {
  try {
    return decodeURIComponent(pathnameOf(path));
  } catch {
    return "";
  }
}

export function isDashboardPath(path: string): boolean {
  const pathname = decodedPathnameOf(path);
  return pathname === "/dashboard" || pathname.startsWith("/dashboard/");
}

/**
 * Resolves the post-auth destination for a known role. Non-dashboard relative
 * paths are honored; role dashboard paths are only honored for the matching
 * role, otherwise the role's own dashboard is used.
 */
export function resolvePostAuthPath(options: {
  nextPath: string | null | undefined;
  role: UserRole;
  dashboardPath?: string;
}): string {
  const fallback = options.dashboardPath ?? `/dashboard/${options.role}`;
  const nextPath = sanitizeNextPath(options.nextPath);
  if (!nextPath) return fallback;
  if (!isDashboardPath(nextPath)) return nextPath;

  const requestedRole = normalizeRole(decodedPathnameOf(nextPath).split("/")[2]);
  return requestedRole === options.role ? nextPath : fallback;
}

/**
 * OAuth callbacks complete before the role-aware dashboard page runs, so only
 * safe non-dashboard paths are preserved; dashboard targets use `/dashboard`,
 * which redirects to the role-appropriate dashboard.
 */
export function socialCallbackPath(nextPath: string | null | undefined): string {
  const safe = sanitizeNextPath(nextPath);
  if (!safe || isDashboardPath(safe)) return DEFAULT_AUTH_CALLBACK;
  return safe;
}
