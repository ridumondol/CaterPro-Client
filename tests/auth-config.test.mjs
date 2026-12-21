import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { getSocialProviders } from "../src/lib/auth.ts";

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
