"use client";

import { authClient, safeSignOut } from "./auth-client";
import { clientEnv } from "./env";

/** Returns the BetterAuth JWT used by the Express API. */
export async function getAccessToken(): Promise<string | null> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      const result = await Promise.race([
        authClient.token(),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("Authentication token request timed out")), 5_000),
        ),
      ]);
      if (!result.error && result.data?.token) return result.data.token;
    } catch {
      // Retry session propagation once before returning unauthenticated.
    }
    await new Promise((resolve) => setTimeout(resolve, 300 * (attempt + 1)));
  }
  return null;
}

/** Calls the CaterPro Express API with the current user's JWT attached. */
export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const token = await getAccessToken();
  const headers = new Headers(init.headers);
  const protectedPath =
    path.startsWith("/auth/") ||
    path.startsWith("/users/") ||
    path.startsWith("/admin/") ||
    path.startsWith("/packages/mine") ||
    path.startsWith("/bookings") ||
    path.startsWith("/payments") ||
    path.startsWith("/reviews") ||
    path.startsWith("/analytics") ||
    path.startsWith("/ai/");

  if (!token && protectedPath) {
    return new Response(
      JSON.stringify({
        success: false,
        code: "UNAUTHORIZED",
        message: "Sign in is required",
      }),
      {
        status: 401,
        headers: { "Content-Type": "application/json" },
      },
    );
  }

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${clientEnv.apiUrl}${path}`, {
    ...init,
    headers,
    credentials: "include",
  });

  if (response.status === 401) {
    const payload = await response.clone().json().catch(() => null) as
      | { code?: string }
      | null;
    if (
      payload?.code === "USER_NOT_FOUND" ||
      payload?.code === "INVALID_TOKEN"
    ) {
      await safeSignOut();
    }
  }

  return response;
}
