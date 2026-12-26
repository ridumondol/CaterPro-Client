import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import {
  getRegisteredUserId,
  isAuthenticatedRegistrationSession,
  REGISTRATION_NOT_VERIFIED_MESSAGE,
} from "../src/lib/registration.ts";

const userId = "user_123";
const signUpSuccess = {
  data: {
    token: "session-token",
    user: {
      id: userId,
      email: "customer@example.com",
      name: "Test Customer",
    },
  },
  error: null,
};
const sessionSuccess = {
  data: {
    session: {
      id: "session_123",
      userId,
    },
    user: {
      id: userId,
      email: "customer@example.com",
    },
  },
  error: null,
};

test("Successful signup returns a user ID and matching authenticated session", () => {
  assert.equal(getRegisteredUserId(signUpSuccess), userId);
  assert.equal(isAuthenticatedRegistrationSession(sessionSuccess, userId), true);
  assert.equal(
    REGISTRATION_NOT_VERIFIED_MESSAGE,
    "Registration could not be verified. Please sign in before trying to register again.",
  );
});

test("Empty HTTP 200 signup response is not treated as success", () => {
  const emptySuccessResponse = { data: null, error: null };
  assert.equal(getRegisteredUserId(emptySuccessResponse), null);
  assert.equal(
    isAuthenticatedRegistrationSession({ data: null, error: null }, userId),
    false,
  );
});

test("Signup response with a missing user is not treated as success", () => {
  assert.equal(getRegisteredUserId({ data: { token: "session-token" }, error: null }), null);
  assert.equal(
    getRegisteredUserId({ data: { token: "session-token", user: null }, error: null }),
    null,
  );
  assert.equal(
    getRegisteredUserId({ data: { token: "session-token", user: {} }, error: null }),
    null,
  );
});

test("Signup without a valid authenticated session is not treated as success", () => {
  const returnedUserId = getRegisteredUserId(signUpSuccess);
  assert.equal(returnedUserId, userId);
  assert.equal(isAuthenticatedRegistrationSession({ data: null, error: null }, returnedUserId), false);
  assert.equal(
    isAuthenticatedRegistrationSession({ data: { session: null, user: null }, error: null }, returnedUserId),
    false,
  );
  assert.equal(
    isAuthenticatedRegistrationSession(
      {
        data: {
          session: { id: "session_123", userId: "other_user" },
          user: { id: userId },
        },
        error: null,
      },
      returnedUserId,
    ),
    false,
  );
});

test("Session verification requires a non-empty session.userId matching the registered user", () => {
  const validSession = {
    session: { id: "session_123", userId },
    user: { id: userId },
  };
  assert.equal(
    isAuthenticatedRegistrationSession({ data: validSession, error: null }, userId),
    true,
  );

  for (const invalidSession of [
    { session: { id: "session_123" }, user: { id: userId } },
    { session: { id: "session_123", userId: "" }, user: { id: userId } },
    { session: { id: "session_123", userId: "   " }, user: { id: userId } },
    { session: { id: "session_123", userId: null }, user: { id: userId } },
    { session: { id: "session_123", userId: 123 }, user: { id: userId } },
    { session: { id: "session_123", userId: "other_user" }, user: { id: userId } },
    { session: { id: "session_123", userId }, user: { id: "other_user" } },
    { session: { id: "", userId }, user: { id: userId } },
    { session: { id: "session_123", userId }, user: null },
  ]) {
    assert.equal(
      isAuthenticatedRegistrationSession({ data: invalidSession, error: null }, userId),
      false,
      JSON.stringify(invalidSession),
    );
  }

  assert.equal(
    isAuthenticatedRegistrationSession(
      { data: validSession, error: { message: "Session lookup failed" } },
      userId,
    ),
    false,
  );
  assert.equal(
    isAuthenticatedRegistrationSession({ data: validSession, error: null }, ""),
    false,
  );
  assert.equal(
    getRegisteredUserId({ data: { token: "session-token", user: { id: "   " } }, error: null }),
    null,
  );
});

test("Register form verifies signup and session before success UI or redirect", async () => {
  const source = await readFile(
    new URL("../src/components/auth/register-form.tsx", import.meta.url),
    "utf8",
  );
  const stateDeclaration = source.indexOf(
    "const [registrationVerificationFailed, setRegistrationVerificationFailed] = useState(false)",
  );
  const registrationStarted = source.indexOf("setRegistrationVerificationFailed(true)");
  const signupCall = source.indexOf("authClient.signUp.email(");
  const userIdCheck = source.indexOf("getRegisteredUserId(result)");
  const sessionCall = source.indexOf("authClient.getSession()");
  const sessionCheck = source.indexOf("isAuthenticatedRegistrationSession(sessionResult, userId)");
  const verificationSucceeded = source.indexOf("setRegistrationVerificationFailed(false)");
  const successToast = source.indexOf("toast.success");
  const redirect = source.indexOf("router.replace(dashboardPathForRole(\"customer\"))");

  assert.ok(stateDeclaration >= 0);
  assert.ok(registrationStarted > stateDeclaration);
  assert.ok(signupCall > registrationStarted);
  assert.ok(userIdCheck > signupCall);
  assert.ok(sessionCall > userIdCheck);
  assert.ok(sessionCheck > sessionCall);
  assert.ok(verificationSucceeded > sessionCheck);
  assert.ok(successToast > verificationSucceeded);
  assert.ok(redirect > successToast);
  assert.match(source, /setFormError\(REGISTRATION_NOT_VERIFIED_MESSAGE\)/);
  assert.equal((source.match(/authClient\.signUp\.email\(/g) || []).length, 1);
  assert.ok(
    source.includes("if (isPending || !data?.session || registrationVerificationFailed) return;"),
  );
  assert.ok(
    source.includes("if (!registrationVerificationFailed && (isPending || data?.session)) {"),
  );
});
