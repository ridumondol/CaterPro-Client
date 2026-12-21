"use client";

import { apiFetch, getAccessToken } from "./api";
import { dashboardPathForRole, normalizeRole, type UserRole } from "./roles";

interface MeResponse {
  data?: { role?: unknown };
}

/** Resolves the dashboard route from the backend-confirmed role, never from a form value. */
export async function resolveDashboardPath(fallbackRole: UserRole = "customer"): Promise<string> {
  try {
    const token = await getAccessToken();
    if (!token) return dashboardPathForRole(fallbackRole);

    const response = await Promise.race([
      apiFetch("/auth/me"),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("Role verification timed out")), 10_000),
      ),
    ]);
    if (!response.ok) return dashboardPathForRole(fallbackRole);

    const payload = (await response.json().catch(() => null)) as MeResponse | null;
    const role = normalizeRole(payload?.data?.role);
    return dashboardPathForRole(role ?? fallbackRole);
  } catch {
    return dashboardPathForRole(fallbackRole);
  }
}
