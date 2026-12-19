"use client";

import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields, jwtClient } from "better-auth/client/plugins";
import { clientEnv } from "./env";
import type { CaterProAuth } from "./auth";

export const authClient = createAuthClient({
  baseURL: clientEnv.appUrl,
  plugins: [inferAdditionalFields<CaterProAuth>(), jwtClient()],
});
