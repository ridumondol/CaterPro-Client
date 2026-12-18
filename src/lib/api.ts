"use client";

import { authClient } from "./auth-client";
import { clientEnv } from "./env";

/** Returns the BetterAuth JWT used by the Express API. */
export async function getAccessToken(): Promise<string | null> {
  const { data, error } = await authClient.token();
  if (error || !data?.token) return null;
  return data.token;
}

/** Calls the CaterPro Express API with the current user's JWT attached. */
export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const token = await getAccessToken();
  const headers = new Headers(init.headers);
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  return fetch(`${clientEnv.apiUrl}${path}`, {
    ...init,
    headers,
    credentials: "include",
  });
}
