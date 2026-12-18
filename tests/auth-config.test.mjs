import assert from "node:assert/strict";
import test from "node:test";
import { getSocialProviders } from "../src/lib/auth.ts";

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
