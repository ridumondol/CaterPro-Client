import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import {
  getSocialProviders,
  resolveAuthBaseURL,
  resolveMongoDatabase,
  sendPasswordResetEmail,
} from "../src/lib/auth.ts";
import { forgotPasswordSchema, resetPasswordSchema } from "../src/lib/validation.ts";
import { isLocalBuildEnvironment, readPublicUrl } from "../src/lib/env.ts";
import { isLoopbackHost, validateMongoDestination } from "../src/lib/mongo-host.ts";

test("Local production build bypasses deployment-only public host guards", () => {
  assert.equal(
    isLocalBuildEnvironment({
      NODE_ENV: "production",
      NEXT_PHASE: "phase-production-build",
      VERCEL: undefined,
    }),
    true,
  );
  assert.equal(
    isLocalBuildEnvironment({
      NODE_ENV: "production",
      NEXT_PHASE: "phase-production-build",
      VERCEL: "1",
    }),
    false,
  );
});

test("BetterAuth uses one canonical origin for its base URL and JWT claims", () => {
  assert.equal(
    resolveAuthBaseURL({
      NODE_ENV: "production",
      VERCEL: "1",
      BETTER_AUTH_URL: "https://auth.caterpro.example/",
      NEXT_PUBLIC_APP_URL: "https://auth.caterpro.example",
    }),
    "https://auth.caterpro.example",
  );
});

test("BetterAuth rejects a public app origin that differs from its canonical origin", () => {
  assert.throws(
    () =>
      resolveAuthBaseURL({
        NODE_ENV: "production",
        VERCEL: "1",
        BETTER_AUTH_URL: "https://auth.caterpro.example",
        NEXT_PUBLIC_APP_URL: "https://other.caterpro.example",
      }),
    /NEXT_PUBLIC_APP_URL must match BETTER_AUTH_URL/,
  );
});

test("production BetterAuth requires a public HTTPS origin", () => {
  assert.throws(
    () =>
      resolveAuthBaseURL({
        NODE_ENV: "production",
        VERCEL: "1",
        BETTER_AUTH_URL: "http://auth.caterpro.example",
        NEXT_PUBLIC_APP_URL: "http://auth.caterpro.example",
      }),
    /public HTTPS origin/,
  );
  assert.equal(
    resolveAuthBaseURL({
      NODE_ENV: "development",
      BETTER_AUTH_URL: "http://localhost:3000",
      NEXT_PUBLIC_APP_URL: "http://localhost:3000/",
    }),
    "http://localhost:3000",
  );
});

test("production public application URLs require HTTPS", () => {
  const productionEnv = {
    NODE_ENV: "production",
    NEXT_PHASE: "phase-production-server",
    VERCEL: "1",
  };
  assert.throws(
    () =>
      readPublicUrl(
        "NEXT_PUBLIC_API_URL",
        "http://api.caterpro.example",
        "http://localhost:5000",
        productionEnv,
      ),
    /must use https/,
  );
  assert.equal(
    readPublicUrl(
      "NEXT_PUBLIC_API_URL",
      "https://api.caterpro.example",
      "http://localhost:5000",
      productionEnv,
    ),
    "https://api.caterpro.example",
  );
  assert.throws(
    () =>
      readPublicUrl(
        "NEXT_PUBLIC_APP_URL",
        "https://app.caterpro.example/subpath",
        "http://localhost:3000",
        productionEnv,
      ),
    /must be a public URL/,
  );
  assert.throws(
    () =>
      readPublicUrl(
        "NEXT_PUBLIC_API_URL",
        "https://user:password@api.caterpro.example",
        "http://localhost:5000",
        productionEnv,
      ),
    /must be a public URL/,
  );
});

test("production BetterAuth rejects loopback MongoDB destinations and accepts remote hosts", () => {
  validateMongoDestination("mongodb+srv://cluster.example.invalid/caterpro", true);
  assert.equal(isLoopbackHost("cluster.example.invalid"), false);
  for (const host of ["localhost", "db.localhost", "127.0.0.1", "127.2.3.4", "0.0.0.0", "[::]", "[::1]", "[0:0:0:0:0:0:0:1]", "[::ffff:127.0.0.1]", "[::ffff:7f00:1]"]) {
    assert.equal(isLoopbackHost(host), true);
    assert.throws(
      () => validateMongoDestination(`mongodb://${host}:27017/caterpro`, true),
      /loopback host/,
    );
  }
  assert.doesNotThrow(() => validateMongoDestination("mongodb://127.0.0.1:27017/caterpro_local", false));
});

test("OAuth buttons render when their provider is enabled", async () => {
  const source = await readFile(
    new URL("../src/components/google-auth-button.tsx", import.meta.url),
    "utf8",
  );
  assert.match(source, /<SocialAuthButton/);
  assert.doesNotMatch(source, /enabled\?\.|if \(enabled\)/);
});

test("Social login buttons use a spaced vertical stack and official GitHub mark", async () => {
  const loginSource = await readFile(
    new URL("../src/components/auth/login-form.tsx", import.meta.url),
    "utf8",
  );
  const registerSource = await readFile(
    new URL("../src/components/auth/register-form.tsx", import.meta.url),
    "utf8",
  );
  const githubSource = await readFile(
    new URL("../src/components/github-auth-button.tsx", import.meta.url),
    "utf8",
  );

  assert.match(loginSource, /className="space-y-3"/);
  assert.match(registerSource, /className="space-y-3"/);
  assert.match(githubSource, /M12 \.297c-6\.63/);
});

test("Google OAuth is configured only when both credentials are present", () => {
  const configured = getSocialProviders({
    GOOGLE_CLIENT_ID: " test-client-id ",
    GOOGLE_CLIENT_SECRET: " test-client-secret ",
  });
  assert.deepEqual(configured, {
    google: { clientId: "test-client-id", clientSecret: "test-client-secret" },
  });

  assert.deepEqual(getSocialProviders({ GOOGLE_CLIENT_ID: "test-client-id" }), {});
  assert.deepEqual(
    getSocialProviders({ GOOGLE_CLIENT_SECRET: "test-client-secret" }),
    {},
  );
  assert.deepEqual(
    getSocialProviders({
      GOOGLE_CLIENT_ID: "   ",
      GOOGLE_CLIENT_SECRET: "test-client-secret",
    }),
    {},
  );
});

test("GitHub OAuth is configured only when both credentials are present", () => {
  const configured = getSocialProviders({
    GITHUB_CLIENT_ID: " test-client-id ",
    GITHUB_CLIENT_SECRET: " test-client-secret ",
  });
  assert.deepEqual(configured, {
    github: { clientId: "test-client-id", clientSecret: "test-client-secret" },
  });

  assert.deepEqual(getSocialProviders({ GITHUB_CLIENT_ID: "test-client-id" }), {});
  assert.deepEqual(
    getSocialProviders({ GITHUB_CLIENT_SECRET: "test-client-secret" }),
    {},
  );
  assert.deepEqual(
    getSocialProviders({
      GITHUB_CLIENT_ID: "   ",
      GITHUB_CLIENT_SECRET: "test-client-secret",
    }),
    {},
  );
});

test("Google and GitHub can be configured independently", () => {
  const onlyGoogle = getSocialProviders({
    GOOGLE_CLIENT_ID: "google-id",
    GOOGLE_CLIENT_SECRET: "google-secret",
  });
  assert.deepEqual(onlyGoogle, {
    google: { clientId: "google-id", clientSecret: "google-secret" },
  });

  const onlyGitHub = getSocialProviders({
    GITHUB_CLIENT_ID: "github-id",
    GITHUB_CLIENT_SECRET: "github-secret",
  });
  assert.deepEqual(onlyGitHub, {
    github: { clientId: "github-id", clientSecret: "github-secret" },
  });

  const both = getSocialProviders({
    GOOGLE_CLIENT_ID: "google-id",
    GOOGLE_CLIENT_SECRET: "google-secret",
    GITHUB_CLIENT_ID: "github-id",
    GITHUB_CLIENT_SECRET: "github-secret",
  });
  assert.deepEqual(both, {
    google: { clientId: "google-id", clientSecret: "google-secret" },
    github: { clientId: "github-id", clientSecret: "github-secret" },
  });
});

test("Forgot password accepts only a valid email", () => {
  assert.equal(forgotPasswordSchema.safeParse({ email: "invalid" }).success, false);
  assert.equal(
    forgotPasswordSchema.safeParse({ email: "member@caterpro.com" }).success,
    true,
  );
});

test("Reset password enforces strength and confirmation", () => {
  assert.equal(
    resetPasswordSchema.safeParse({
      password: "short",
      confirmPassword: "short",
    }).success,
    false,
  );
  assert.equal(
    resetPasswordSchema.safeParse({
      password: "Cater123!",
      confirmPassword: "Cater124!",
    }).success,
    false,
  );
  assert.equal(
    resetPasswordSchema.safeParse({
      password: "Cater123!",
      confirmPassword: "Cater123!",
    }).success,
    true,
  );
});

test("Password reset configuration expires tokens and revokes sessions", async () => {
  const source = await readFile(
    new URL("../src/lib/auth.ts", import.meta.url),
    "utf8",
  );
  assert.match(source, /resetPasswordTokenExpiresIn: 3600/);
  assert.match(source, /revokeSessionsOnPasswordReset: true/);
  assert.match(source, /sendResetPassword:/);
  assert.match(source, /"\/request-password-reset"/);
});

test("Password reset email delivery rejects missing configuration and uses Brevo", async () => {
  const previousKey = process.env.BREVO_API_KEY;
  const previousFrom = process.env.EMAIL_FROM;
  const previousFromName = process.env.EMAIL_FROM_NAME;
  const previousFetch = globalThis.fetch;
  delete process.env.BREVO_API_KEY;

  await assert.rejects(
    () => sendPasswordResetEmail({
      user: { name: "Test Member", email: "member@caterpro.com" },
      url: "https://client.example/reset-password?token=hidden",
      token: "hidden",
    }),
    /not configured/,
  );

  process.env.BREVO_API_KEY = "test-brevo-key";
  process.env.EMAIL_FROM = "noreply@example.com";
  process.env.EMAIL_FROM_NAME = "CaterPro";
  let request;
  globalThis.fetch = async (url, options) => {
    request = { url, options };
    return new Response(JSON.stringify({
      id: "email-test",
      sender: { name: "CaterPro", email: "CaterPro <noreply@example.com>" },
      to: [{ email: "member@caterpro.com" }],
      subject: "Reset your CaterPro password",
      htmlContent: "<p>Hello</p>",
    }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };

  await sendPasswordResetEmail({
    user: { name: "Test Member", email: "member@caterpro.com" },
    url: "https://client.example/reset-password?token=hidden",
    token: "hidden",
  });

  assert.equal(request.url, "https://api.brevo.com/v3/smtp/email");
  assert.equal(request.options.headers["api-key"], "test-brevo-key");
  assert.equal(request.options.headers.Authorization, undefined);
  const body = JSON.parse(request.options.body);
  assert.equal(body.to[0].email, "member@caterpro.com");
  assert.deepEqual(body.sender, {
    name: "CaterPro",
    email: "noreply@example.com",
  });
  assert.match(body.htmlContent, /Reset your password/);

  globalThis.fetch = previousFetch;
  if (previousKey === undefined) delete process.env.BREVO_API_KEY;
  else process.env.BREVO_API_KEY = previousKey;
  if (previousFrom === undefined) delete process.env.EMAIL_FROM;
  else process.env.EMAIL_FROM = previousFrom;
  if (previousFromName === undefined) delete process.env.EMAIL_FROM_NAME;
  else process.env.EMAIL_FROM_NAME = previousFromName;
});

test("Email login has a timeout and refreshes the session role", async () => {
  const source = await readFile(
    new URL("../src/components/auth/login-form.tsx", import.meta.url),
    "utf8",
  );
  assert.match(source, /Sign-in timed out/);
  assert.match(source, /authClient\.getSession/);
  assert.match(source, /account role could not be verified/);
  assert.doesNotMatch(source, /sessionRole \?\? "customer"/);
});

test("Social login uses the deployed app callback and a timeout", async () => {
  const source = await readFile(
    new URL("../src/components/google-auth-button.tsx", import.meta.url),
    "utf8",
  );
  assert.match(source, /Social sign-in timed out/);
  assert.match(source, /callbackURL: `\$\{clientEnv\.appUrl\}\/dashboard`/);
});

test("Only genuine invalid sessions sign out; hydration stays hydrated", async () => {
  const source = await readFile(
    new URL("../src/components/auth-guard.tsx", import.meta.url),
    "utf8",
  );
  assert.match(source, /safeSignOut/);
  assert.match(source, /genuineSessionError/);
  assert.doesNotMatch(source, /session could not be loaded/);
  assert.match(source, /\/login\?next=/);
});

test("Protected API calls do not issue requests without a JWT", async () => {
  const source = await readFile(
    new URL("../src/lib/api.ts", import.meta.url),
    "utf8",
  );
  assert.match(source, /if \(!token && protectedPath\)/);
  assert.match(source, /code: "UNAUTHORIZED"/);
  assert.match(source, /Sign in is required/);
});

test("Login rejects mismatched dashboard role targets", async () => {
  const source = await readFile(
    new URL("../src/components/auth/login-form.tsx", import.meta.url),
    "utf8",
  );
  assert.match(source, /canUseNext/);
  assert.match(source, /attempt < 2/);
  assert.match(source, /requestedRole === sessionRole/);
  assert.match(source, /router\.replace\(destinationUrl\)/);
});

test("Session hydration and cookie persistence do not depend on JWT synchronization", async () => {
  const authSource = await readFile(
    new URL("../src/lib/auth.ts", import.meta.url),
    "utf8",
  );
  const clientSource = await readFile(
    new URL("../src/lib/auth-client.ts", import.meta.url),
    "utf8",
  );
  const loginSource = await readFile(
    new URL("../src/components/auth/login-form.tsx", import.meta.url),
    "utf8",
  );
  const guardSource = await readFile(
    new URL("../src/components/auth-guard.tsx", import.meta.url),
    "utf8",
  );

  assert.match(authSource, /const baseURL = resolveAuthBaseURL\(\)/);
  assert.match(authSource, /import "server-only"/);
  assert.match(authSource, /httpOnly: true/);
  assert.match(authSource, /sameSite: "lax"/);
  assert.match(authSource, /secure: process\.env\.NODE_ENV === "production"/);
  assert.match(clientSource, /credentials: "include"/);
  assert.doesNotMatch(loginSource, /getAccessToken/);
  assert.doesNotMatch(loginSource, /sessionWaitTimedOut/);
  assert.doesNotMatch(guardSource, /setTimeout\(async \(\) => \{/);
  assert.match(guardSource, /genuineSessionError/);
});

test("MongoDB database selection isolates Production, Vercel Preview, and Local", () => {
  const uri = "mongodb+srv://test-user:test-password@cluster.example.invalid/caterpro";

  assert.equal(
    resolveMongoDatabase({
      NODE_ENV: "production",
      VERCEL: "1",
      VERCEL_ENV: "production",
      MONGODB_URI: uri,
      MONGODB_DB_NAME: "caterpro",
    }).dbName,
    "caterpro",
  );

  assert.equal(
    resolveMongoDatabase({
      NODE_ENV: "production",
      VERCEL: "1",
      VERCEL_ENV: "preview",
      MONGODB_URI: uri,
      MONGODB_DB_NAME: "caterpro_preview",
    }).dbName,
    "caterpro_preview",
  );

  assert.throws(
    () => resolveMongoDatabase({
      NODE_ENV: "production",
      VERCEL: "1",
      VERCEL_ENV: "preview",
      MONGODB_URI: uri,
      MONGODB_DB_NAME: "caterpro",
    }),
    /Preview MONGODB_DB_NAME must be caterpro_preview/,
  );

  assert.equal(
    resolveMongoDatabase({
      NODE_ENV: "development",
      MONGODB_URI: uri,
    }).dbName,
    "caterpro_local",
  );

  assert.equal(
    resolveMongoDatabase({
      NODE_ENV: "development",
      MONGODB_URI: uri,
      MONGODB_DB_NAME: "my_local_db",
    }).dbName,
    "my_local_db",
  );
});