import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { nextCookies } from "better-auth/next-js";
import { jwt } from "better-auth/plugins";
import { MongoClient } from "mongodb";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value || value.trim().length === 0) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function requireMongoDatabase(): { uri: string; dbName: string } {
  const uri = requireEnv("MONGODB_URI").trim();
  if (!uri.startsWith("mongodb://") && !uri.startsWith("mongodb+srv://")) {
    throw new Error("Invalid MONGODB_URI configuration");
  }

  const dbName =
    process.env.NODE_ENV === "production"
      ? requireEnv("MONGODB_DB_NAME").trim()
      : (process.env.MONGODB_DB_NAME || "caterpro_local").trim();

  if (!dbName) {
    throw new Error("Invalid MONGODB_DB_NAME configuration");
  }
  return { uri, dbName };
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

export async function sendPasswordResetEmail(
  data: {
    user: { name?: string; email: string };
    url: string;
    token: string;
  },
): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();
  if (!apiKey || !from) {
    throw new Error("Password reset email delivery is not configured");
  }

  const name = escapeHtml(data.user.name?.trim() || "CaterPro member");
  const resetUrl = escapeHtml(data.url);
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [data.user.email],
      subject: "Reset your CaterPro password",
      html: `
        <p>Hello ${name},</p>
        <p>We received a request to reset your CaterPro password.</p>
        <p><a href="${resetUrl}">Reset your password</a></p>
        <p>This link expires in one hour and can only be used once.</p>
        <p>If you did not request this, you can ignore this email.</p>
      `.trim(),
    }),
  });

  if (!response.ok) {
    throw new Error("Password reset email could not be delivered");
  }
}

function createAuth() {
  const configuredBaseURL = requireEnv("BETTER_AUTH_URL").replace(/\/$/, "");
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || configuredBaseURL).replace(/\/$/, "");
  const baseURL = appUrl;
  if (process.env.NODE_ENV === "production") {
    let parsedBase: URL;
    try {
      parsedBase = new URL(baseURL);
    } catch {
      throw new Error("Invalid production environment variable (must be an absolute URL): BETTER_AUTH_URL");
    }
    const host = parsedBase.hostname.toLowerCase().replace(/^\[|\]$/g, "");
    if (
      (parsedBase.protocol !== "http:" && parsedBase.protocol !== "https:") ||
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0" ||
      host === "::1"
    ) {
      throw new Error("Production environment variable BETTER_AUTH_URL must be a non-localhost http/https URL");
    }
  }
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
  const dbName = mongo.dbName;

  return betterAuth({
    baseURL,
    secret: requireEnv("BETTER_AUTH_SECRET"),
    trustedOrigins: [baseURL, appUrl],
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
    // privileged role. Managers/admins are promoted by the admin seed script
    // or a future admin-only API.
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

export type CaterProAuth = ReturnType<typeof createAuth>;

let cachedAuth: CaterProAuth | null = null;

/** Lazily creates the BetterAuth instance so builds do not require secrets. */
export function getAuth(): CaterProAuth {
  if (!cachedAuth) {
    cachedAuth = createAuth();
  }
  return cachedAuth;
}
