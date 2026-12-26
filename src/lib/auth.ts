import "server-only";

import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { nextCookies } from "better-auth/next-js";
import { jwt } from "better-auth/plugins";
import { MongoClient } from "mongodb";
import { isLoopbackHost, validateMongoDestination } from "./mongo-host.ts";

function isLocalBuildEnvironment(env: NodeJS.ProcessEnv = process.env): boolean {
  return (
    env.NODE_ENV === "production" &&
    env.NEXT_PHASE === "phase-production-build" &&
    env.VERCEL !== "1"
  );
}

function requireEnv(name: string, env: NodeJS.ProcessEnv = process.env): string {
  const value = env[name];
  if (!value || value.trim().length === 0) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export function resolveAuthBaseURL(env: NodeJS.ProcessEnv = process.env): string {
  const configuredURL = env.BETTER_AUTH_URL?.trim();
  if (!configuredURL) {
    throw new Error("Missing required environment variable: BETTER_AUTH_URL");
  }

  let parsedURL: URL;
  try {
    parsedURL = new URL(configuredURL);
  } catch {
    throw new Error("Invalid BETTER_AUTH_URL configuration");
  }

  if (
    (parsedURL.protocol !== "http:" && parsedURL.protocol !== "https:") ||
    parsedURL.username ||
    parsedURL.password ||
    parsedURL.pathname !== "/" ||
    parsedURL.search ||
    parsedURL.hash
  ) {
    throw new Error("BETTER_AUTH_URL must be an origin without credentials or a path");
  }

  const authOrigin = parsedURL.origin;
  const publicAppURL = env.NEXT_PUBLIC_APP_URL?.trim();
  if (publicAppURL) {
    let parsedPublicAppURL: URL;
    try {
      parsedPublicAppURL = new URL(publicAppURL);
    } catch {
      throw new Error("Invalid NEXT_PUBLIC_APP_URL configuration");
    }
    if (
      parsedPublicAppURL.username ||
      parsedPublicAppURL.password ||
      parsedPublicAppURL.pathname !== "/" ||
      parsedPublicAppURL.search ||
      parsedPublicAppURL.hash ||
      parsedPublicAppURL.origin !== authOrigin
    ) {
      throw new Error("NEXT_PUBLIC_APP_URL must match BETTER_AUTH_URL");
    }
  }

  if (env.NODE_ENV === "production" && !isLocalBuildEnvironment(env)) {
    if (
      parsedURL.protocol !== "https:" ||
      isLoopbackHost(parsedURL.hostname)
    ) {
      throw new Error("Production BETTER_AUTH_URL must be a public HTTPS origin");
    }
  }

  return authOrigin;
}

export function resolveMongoDatabase(env: NodeJS.ProcessEnv = process.env): { uri: string; dbName: string } {
  const uri = requireEnv("MONGODB_URI", env).trim();
  if (!uri.startsWith("mongodb://") && !uri.startsWith("mongodb+srv://")) {
    throw new Error("Invalid MONGODB_URI configuration");
  }

  const isProductionRuntime =
    env.NODE_ENV === "production" && !isLocalBuildEnvironment(env);

  validateMongoDestination(uri, isProductionRuntime);

  if (!isProductionRuntime) {
    return {
      uri,
      dbName: (env.MONGODB_DB_NAME || "caterpro_local").trim(),
    };
  }

  const dbName = requireEnv("MONGODB_DB_NAME", env).trim();
  const isVercelPreview = env.VERCEL === "1" && env.VERCEL_ENV === "preview";
  const expectedDatabase = isVercelPreview ? "caterpro_preview" : "caterpro";

  if (dbName !== expectedDatabase) {
    throw new Error(
      `${isVercelPreview ? "Preview" : "Production"} MONGODB_DB_NAME must be ${expectedDatabase}`,
    );
  }

  return { uri, dbName };
}

function requireMongoDatabase(): { uri: string; dbName: string } {
  return resolveMongoDatabase();
}
type SocialProviderEnv = Record<string, string | undefined>;

/** Social OAuth providers are optional; skip any that are not configured. */
export function getSocialProviders(env: SocialProviderEnv = process.env) {
  const providers: Record<string, { clientId: string; clientSecret: string }> = {};

  const googleClientId = env.GOOGLE_CLIENT_ID?.trim();
  const googleClientSecret = env.GOOGLE_CLIENT_SECRET?.trim();
  if (googleClientId && googleClientSecret) {
    providers.google = { clientId: googleClientId, clientSecret: googleClientSecret };
  }

  const githubClientId = env.GITHUB_CLIENT_ID?.trim();
  const githubClientSecret = env.GITHUB_CLIENT_SECRET?.trim();
  if (githubClientId && githubClientSecret) {
    providers.github = { clientId: githubClientId, clientSecret: githubClientSecret };
  }

  return providers;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const APPROVED_BREVO_ERROR_CODES: ReadonlySet<string> = new Set(["unauthorized"]);

type BrevoErrorCategory =
  | "invalid_api_key"
  | "unauthorized_ip"
  | "unknown_unauthorized";

type BrevoErrorDiagnostic = {
  event: "brevo-password-reset-error";
  status: number;
  code: string;
  category: BrevoErrorCategory;
};

function classifyBrevoUnauthorizedMessage(message: string): BrevoErrorCategory {
  const normalized = message.replace(/\s+/g, " ").trim();

  const mentionsIp = /\b(?:ips?(?:\s+address(?:es)?)?|source\s+ip|client\s+ip)\b/i.test(normalized);
  const hasUnauthorizedIpWording = /\b(?:not\s+authori[sz]ed|unauthori[sz]ed|unrecogni[sz]ed|not\s+recogni[sz]ed|not\s+verified|unverified|blocked|not\s+allowed|not\s+allowlisted|not\s+whitelisted|allowlist|whitelist)\b/i.test(normalized);
  if (mentionsIp && hasUnauthorizedIpWording) {
    return "unauthorized_ip";
  }

  const mentionsApiKey = /\b(?:api[\s_-]*)?key\b/i.test(normalized);
  const hasInvalidKeyWording = /\b(?:not\s+found|invalid|unknown|revoked|disabled|blocked|suspended|expired|not\s+valid|unverified|not\s+verified|missing|not\s+authori[sz]ed|unauthori[sz]ed)\b/i.test(normalized);
  if (mentionsApiKey && hasInvalidKeyWording) {
    return "invalid_api_key";
  }

  return "unknown_unauthorized";
}

async function readBrevoErrorDiagnostic(response: Response): Promise<BrevoErrorDiagnostic> {
  const base = {
    event: "brevo-password-reset-error" as const,
    status: response.status,
  };

  let body: unknown;
  try {
    body = JSON.parse(await response.text());
  } catch {
    return { ...base, code: "unknown", category: "unknown_unauthorized" };
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ...base, code: "unknown", category: "unknown_unauthorized" };
  }

  const error = body as Record<string, unknown>;
  const approvedCode =
    typeof error.code === "string" && APPROVED_BREVO_ERROR_CODES.has(error.code)
      ? error.code
      : "unknown";

  if (typeof error.code !== "string" || typeof error.message !== "string") {
    return { ...base, code: approvedCode, category: "unknown_unauthorized" };
  }

  return {
    ...base,
    code: approvedCode,
    category: classifyBrevoUnauthorizedMessage(error.message),
  };
}

export async function sendPasswordResetEmail(
  data: {
    user: { name?: string; email: string };
    url: string;
    token: string;
  },
): Promise<void> {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();
  const fromName = process.env.EMAIL_FROM_NAME?.trim() || "CaterPro";
  if (!apiKey || !from) {
    throw new Error("Password reset email delivery is not configured");
  }

  const name = escapeHtml(data.user.name?.trim() || "CaterPro member");
  const resetUrl = escapeHtml(data.url);
  const htmlContent = `
    <p>Hello ${name},</p>
    <p>We received a request to reset your CaterPro password.</p>
    <p><a href="${resetUrl}">Reset your password</a></p>
    <p>This link expires in one hour and can only be used once.</p>
    <p>If you did not request this, you can ignore this email.</p>
  `.trim();

  const payload = {
    sender: { name: fromName, email: from },
    to: [{ email: data.user.email }],
    subject: "Reset your CaterPro password",
    htmlContent,
  };

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const diagnostic = await readBrevoErrorDiagnostic(response);
    console.error(JSON.stringify(diagnostic));
    throw new Error(`Password reset email could not be delivered: ${response.status}`);
  }
}

function createBetterAuthInstance(options: {
  baseURL: string;
  appUrl: string;
  issuer: string;
  audience: string;
  mongoClient: MongoClient;
  dbName: string;
}) {
  const { baseURL, appUrl, issuer, audience, mongoClient, dbName } = options;

  return betterAuth({
    baseURL,
    secret: requireEnv("BETTER_AUTH_SECRET"),
    trustedOrigins: [baseURL],
    database: mongodbAdapter(mongoClient.db(dbName)),
    advanced: {
      useSecureCookies: process.env.NODE_ENV === "production",
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
    },
    account: {
      accountLinking: {
        enabled: true,
        disableImplicitLinking: false,
        requireLocalEmailVerified: true,
        trustedProviders: ["google", "github", "email-password"],
      },
    },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      resetPasswordTokenExpiresIn: 3600,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async (data) => sendPasswordResetEmail(data),
    },
    rateLimit: {
      enabled: process.env.NODE_ENV === "production",
      window: 60,
      max: 100,
      customRules: {
        "/sign-in/email": {
          window: 60,
          max: 10,
        },
        "/sign-in/social": {
          window: 60,
          max: 10,
        },
        "/request-password-reset": {
          window: 600,
          max: 3,
        },
      },
    },
    socialProviders: getSocialProviders(),
    user: {
      additionalFields: {
        role: {
          type: "string",
          required: false,
          defaultValue: "customer",
          input: false,
          index: true,
        },
        isActive: {
          type: "boolean",
          required: false,
          defaultValue: true,
          input: false,
        },
        phone: { type: "string", required: false, input: true },
        address: { type: "string", required: false, input: true },
        businessProfile: { type: "json", required: false, input: true },
      },
    },
    // New accounts (email/password or Google) can never self-assign a
    // privileged role. Managers/admins are promoted only by seed scripts or
    // an admin-only API.
    databaseHooks: {
      user: {
        create: {
          before: async (user) => ({
            data: {
              ...user,
              role: "customer",
              isActive: true,
            },
          }),
        },
      },
    },
    plugins: [
      jwt({
        jwt: {
          issuer,
          audience,
          expirationTime: "15m",
          definePayload: ({ user }) => ({
            id: user.id,
            email: user.email,
            role: user.role ?? "customer",
          }),
        },
      }),
      // Must be last so cookies are written in the Next.js route handler.
      nextCookies(),
    ],
  });
}

export type CaterProAuth = ReturnType<typeof createBetterAuthInstance>;

interface AuthResource {
  instance: CaterProAuth;
  close: () => Promise<void> | void;
}

type AuthResourceFactory = () => Promise<AuthResource>;

async function createDefaultAuthResource(): Promise<AuthResource> {
  const baseURL = resolveAuthBaseURL();
  const appUrl = baseURL;
  const issuer = baseURL;
  const audience = baseURL;

  const mongo = requireMongoDatabase();
  const mongoClient = new MongoClient(mongo.uri, {
    maxPoolSize: 10,
    minPoolSize: 0,
    maxIdleTimeMS: 60_000,
    connectTimeoutMS: 10_000,
    serverSelectionTimeoutMS: 30_000,
    retryReads: true,
    retryWrites: true,
  });

  try {
    await mongoClient.connect();
    const instance = createBetterAuthInstance({
      baseURL,
      appUrl,
      issuer,
      audience,
      mongoClient,
      dbName: mongo.dbName,
    });
    return {
      instance,
      close: async () => {
        await mongoClient.close();
      },
    };
  } catch (error) {
    await mongoClient.close().catch(() => undefined);
    throw error;
  }
}

/**
 * Creates a single-flight BetterAuth lifecycle. Failed or closed instances are
 * never cached, so the next caller retries with a fresh MongoDB connection.
 */
export function createAuthLifecycle(createResource: AuthResourceFactory) {
  let cached: AuthResource | null = null;
  let pending: Promise<AuthResource> | null = null;
  let generation = 0;

  async function getAuth(): Promise<CaterProAuth> {
    if (cached) return cached.instance;
    if (!pending) {
      const startGeneration = generation;
      const creation = (async () => {
        try {
          const resource = await createResource();
          if (startGeneration !== generation) {
            await resource.close();
            throw new Error("Authentication initialization was cancelled because auth was closed.");
          }
          cached = resource;
          return resource;
        } finally {
          if (startGeneration === generation) pending = null;
        }
      })();
      pending = creation;
    }
    const resource = await pending;
    return resource.instance;
  }

  async function close(): Promise<void> {
    generation += 1;
    const active = cached;
    const inFlight = pending;
    cached = null;
    pending = null;

    if (inFlight) {
      try {
        await inFlight;
      } catch {
        // A failed or cancelled initialization is already closed by its creator.
      }
    }
    if (active) {
      await active.close();
    }
  }

  return { getAuth, close };
}

const defaultAuthLifecycle = createAuthLifecycle(createDefaultAuthResource);

/** Lazily connects and creates the BetterAuth instance so builds do not require secrets. */
export function getAuth(): Promise<CaterProAuth> {
  return defaultAuthLifecycle.getAuth();
}

/** Closes the active BetterAuth MongoDB client; primarily for shutdown and tests. */
export function closeAuth(): Promise<void> {
  return defaultAuthLifecycle.close();
}

/** Closes the MongoDB client when a one-shot auth script finishes. */
export async function closeAuthDatabase(): Promise<void> {
  await defaultAuthLifecycle.close();
}
