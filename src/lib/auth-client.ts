"use client";

import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields, jwtClient } from "better-auth/client/plugins";
import { clientEnv } from "./env";
import type { CaterProAuth } from "./auth";

export const authClient = createAuthClient({
  baseURL: clientEnv.appUrl,
  fetchOptions: {
    credentials: "include",
  },
  plugins: [inferAdditionalFields<CaterProAuth>(), jwtClient()],
});

export async function safeSignOut(timeoutMs = 8_000): Promise<{ error?: { message?: string } } | null> {
  try {
    const result = await Promise.race([
      authClient.signOut(),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("Logout timed out")), timeoutMs),
      ),
    ]);
    return result as { error?: { message?: string } } | null;
  } catch (error) {
    return { error: { message: error instanceof Error ? error.message : "Logout timed out" } };
  }
}
