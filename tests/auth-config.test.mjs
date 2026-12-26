import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import {
  getSocialProviders,
  resolveAuthBaseURL,
  resolveMongoDatabase,
  sendPasswordResetEmail,
} from "../src/lib/auth.ts";
import {
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
} from "../src/lib/validation.ts";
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

test("Registration, login, and forgot password trim and lowercase email without stripping Gmail dots or plus aliases", () => {
  const rawEmail = "  Ridu.English+Academy@Gmail.COM  ";
  const normalizedEmail = "ridu.english+academy@gmail.com";

  const login = loginSchema.safeParse({ email: rawEmail, password: "Cater123!" });
  assert.equal(login.success, true);
  assert.equal(login.success && login.data.email, normalizedEmail);

  const forgot = forgotPasswordSchema.safeParse({ email: rawEmail });
  assert.equal(forgot.success, true);
  assert.equal(forgot.success && forgot.data.email, normalizedEmail);

  const signup = signupSchema.safeParse({
    name: "Test Customer",
    email: rawEmail,
    phone: "",
    password: "Cater123!",
    confirmPassword: "Cater123!",
  });
  assert.equal(signup.success, true);
  assert.equal(signup.success && signup.data.email, normalizedEmail);

  const trimmedEmail = forgotPasswordSchema.safeParse({ email: "  member@example.com  " });
  assert.equal(trimmedEmail.success, true);
  assert.equal(trimmedEmail.success && trimmedEmail.data.email, "member@example.com");

  const invalidLogin = loginSchema.safeParse({ email: "  not-an-email  ", password: "x" });
  const invalidForgot = forgotPasswordSchema.safeParse({ email: "  not-an-email  " });
  const invalidSignup = signupSchema.safeParse({
    name: "Test Customer",
    email: "  not-an-email  ",
    phone: "",
    password: "Cater123!",
    confirmPassword: "Cater123!",
  });
  for (const result of [invalidLogin, invalidForgot, invalidSignup]) {
    assert.equal(result.success, false);
    const emailIssue = result.success
      ? null
      : result.error.issues.find((issue) => issue.path[0] === "email");
    assert.equal(emailIssue?.message, "Enter a valid email address.");
  }
});

test("Auth forms send the normalized email returned by validation", async () => {
  for (const formPath of [
    "../src/components/auth/register-form.tsx",
    "../src/components/auth/login-form.tsx",
    "../src/components/auth/forgot-password-form.tsx",
  ]) {
    const source = await readFile(new URL(formPath, import.meta.url), "utf8");
    assert.match(source, /email: parsed\.data\.email/);
  }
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
  assert.equal(request.options.method, "POST");
  assert.equal(request.options.headers["api-key"], "test-brevo-key");
  assert.equal(request.options.headers["Content-Type"], "application/json");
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

async function capturePasswordResetBrevoFailure(createResponse) {
  const previousKey = process.env.BREVO_API_KEY;
  const previousFrom = process.env.EMAIL_FROM;
  const previousFetch = globalThis.fetch;
  const previousConsoleError = console.error;
  const logged = [];
  const resetUrl = "https://client.example/reset-password?token=hidden-reset-token";

  process.env.BREVO_API_KEY = "xkeysib-test-secret-key-0123456789abcdef";
  process.env.EMAIL_FROM = "CaterPro <noreply@example.com>";
  console.error = (...args) => {
    logged.push(args);
  };

  try {
    globalThis.fetch = async () => createResponse();
    let thrown;
    try {
      await sendPasswordResetEmail({
        user: { name: "Test Member", email: "member@caterpro.com" },
        url: resetUrl,
        token: "hidden-reset-token",
      });
    } catch (error) {
      thrown = error;
    }
    return { thrown, logged };
  } finally {
    globalThis.fetch = previousFetch;
    console.error = previousConsoleError;
    if (previousKey === undefined) delete process.env.BREVO_API_KEY;
    else process.env.BREVO_API_KEY = previousKey;
    if (previousFrom === undefined) delete process.env.EMAIL_FROM;
    else process.env.EMAIL_FROM = previousFrom;
  }
}

function assertSafeBrevoDiagnostic(logged, expected, forbiddenValues) {
  assert.equal(logged.length, 1);
  assert.equal(logged[0].length, 1);
  assert.equal(typeof logged[0][0], "string");
  const serialized = logged[0][0];
  const diagnostic = JSON.parse(serialized);
  assert.deepEqual(Object.keys(diagnostic).sort(), ["category", "code", "event", "status"]);
  assert.deepEqual(diagnostic, expected);
  for (const sensitiveValue of forbiddenValues) {
    assert.equal(
      serialized.includes(sensitiveValue),
      false,
      `Brevo diagnostic leaked sensitive value: ${sensitiveValue}`,
    );
  }
}

test("Password reset Brevo classifier logs fixed categories without raw message details", async () => {
  const resetUrl = "https://client.example/reset-password?token=hidden-reset-token";
  const brevoApiKey = "xkeysib-test-secret-key-0123456789abcdef";
  const cases = [
    {
      name: "invalid API key",
      body: {
        code: "unauthorized",
        message: `Key not found for member@caterpro.com using ${resetUrl} token=hidden-reset-token password=hunter2 ${brevoApiKey}`,
        extra: "raw-extra-field-must-not-log",
      },
      category: "invalid_api_key",
      forbidden: [
        "Key not found",
        "member@caterpro.com",
        resetUrl,
        "hidden-reset-token",
        "hunter2",
        brevoApiKey,
        "raw-extra-field-must-not-log",
      ],
    },
    {
      name: "unauthorized IP taking precedence over API-key wording",
      body: {
        code: "unauthorized",
        message: `API key not found from unauthorized IP address 203.0.113.42 for member@caterpro.com using ${resetUrl} token=hidden-reset-token`,
      },
      category: "unauthorized_ip",
      forbidden: [
        "API key not found",
        "203.0.113.42",
        "member@caterpro.com",
        resetUrl,
        "hidden-reset-token",
      ],
    },
    {
      name: "unknown unauthorized message",
      body: {
        code: "unauthorized",
        message: `Unclassified provider detail for member@caterpro.com using ${resetUrl} token=hidden-reset-token secret=top-secret-value`,
        extra: "unexpected-extra-secret",
      },
      category: "unknown_unauthorized",
      forbidden: [
        "Unclassified provider detail",
        "member@caterpro.com",
        resetUrl,
        "hidden-reset-token",
        "top-secret-value",
        "unexpected-extra-secret",
      ],
    },
  ];

  for (const testCase of cases) {
    const { thrown, logged } = await capturePasswordResetBrevoFailure(
      () => new Response(JSON.stringify(testCase.body), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      }),
    );

    assert.equal(thrown?.message, "Password reset email could not be delivered: 401");
    assertSafeBrevoDiagnostic(
      logged,
      {
        event: "brevo-password-reset-error",
        status: 401,
        code: "unauthorized",
        category: testCase.category,
      },
      testCase.forbidden,
    );
  }
});

test("Password reset Brevo classifier handles malformed, non-string, and unapproved fields safely", async () => {
  const resetUrl = "https://client.example/reset-password?token=hidden-reset-token";
  const brevoApiKey = "xkeysib-test-secret-key-0123456789abcdef";
  const baseDiagnostic = {
    event: "brevo-password-reset-error",
    status: 401,
  };
  const cases = [
    {
      name: "malformed JSON",
      rawBody: `{"code":"unauthorized","message":"Key not found member@caterpro.com ${resetUrl} token=hidden-reset-token ${brevoApiKey}`,
      expected: { ...baseDiagnostic, code: "unknown", category: "unknown_unauthorized" },
      forbidden: [
        "Key not found",
        "member@caterpro.com",
        resetUrl,
        "hidden-reset-token",
        brevoApiKey,
      ],
    },
    {
      name: "non-object JSON",
      rawBody: '"unexpected-json-string-secret member@caterpro.com"',
      expected: { ...baseDiagnostic, code: "unknown", category: "unknown_unauthorized" },
      forbidden: ["unexpected-json-string-secret", "member@caterpro.com"],
    },
    {
      name: "null JSON",
      rawBody: "null",
      expected: { ...baseDiagnostic, code: "unknown", category: "unknown_unauthorized" },
      forbidden: ["null"],
    },
    {
      name: "non-string code",
      rawBody: JSON.stringify({
        code: 401,
        message: "Key not found for member@caterpro.com token=hidden-reset-token",
      }),
      expected: { ...baseDiagnostic, code: "unknown", category: "unknown_unauthorized" },
      forbidden: ["Key not found", "member@caterpro.com", "hidden-reset-token"],
    },
    {
      name: "non-string message",
      rawBody: JSON.stringify({
        code: "unauthorized",
        message: { token: "message-object-secret" },
      }),
      expected: { ...baseDiagnostic, code: "unauthorized", category: "unknown_unauthorized" },
      forbidden: ["message-object-secret", "token"],
    },
    {
      name: "unapproved code",
      rawBody: JSON.stringify({
        code: "invalid_parameter",
        message: "Key not found for member@caterpro.com",
      }),
      expected: { ...baseDiagnostic, code: "unknown", category: "invalid_api_key" },
      forbidden: ["invalid_parameter", "Key not found", "member@caterpro.com"],
    },
    {
      name: "provider-looking secret as code",
      rawBody: JSON.stringify({
        code: "xkeysib-unapproved-code-secret",
        message: "IP address 203.0.113.42 is not authorized",
      }),
      expected: { ...baseDiagnostic, code: "unknown", category: "unauthorized_ip" },
      forbidden: ["xkeysib-unapproved-code-secret", "203.0.113.42", "IP address"],
    },
  ];

  for (const testCase of cases) {
    const { thrown, logged } = await capturePasswordResetBrevoFailure(
      () => new Response(testCase.rawBody, {
        status: 401,
        headers: { "Content-Type": "application/json" },
      }),
    );

    assert.equal(thrown?.message, "Password reset email could not be delivered: 401");
    assertSafeBrevoDiagnostic(logged, testCase.expected, testCase.forbidden);
  }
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
  assert.match(
    source,
    /callbackURL: `\$\{clientEnv\.appUrl\}\$\{socialCallbackPath\(nextPath\)\}`/,
  );
  assert.match(source, /nextPath\?: string \| null/);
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
  assert.match(source, /sanitizeNextPath\(searchParams\.get\("next"\)\)/);
  assert.match(source, /resolvePostAuthPath\(\{/);
  assert.match(source, /attempt < 2/);
  assert.match(source, /router\.replace\(destinationUrl\)/);
  assert.match(source, /router\.replace\(\s*resolvePostAuthPath\(/);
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
  assert.match(authSource, /const appUrl = baseURL/);
  assert.match(authSource, /const issuer = baseURL/);
  assert.match(authSource, /const audience = baseURL/);
  assert.match(authSource, /trustedOrigins: \[baseURL\]/);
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
