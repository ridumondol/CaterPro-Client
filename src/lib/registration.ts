export const REGISTRATION_NOT_VERIFIED_MESSAGE =
  "Registration could not be verified. Please sign in before trying to register again.";

export function getRegisteredUserId(result: unknown): string | null {
  if (!result || typeof result !== "object") return null;
  const envelope = result as { data?: unknown; error?: unknown };
  if (envelope.error) return null;

  const data = envelope.data;
  if (!data || typeof data !== "object") return null;
  const user = (data as { user?: unknown }).user;
  if (!user || typeof user !== "object") return null;

  const id = (user as { id?: unknown }).id;
  return typeof id === "string" && id.trim().length > 0 ? id : null;
}

export function isAuthenticatedRegistrationSession(
  result: unknown,
  userId: string,
): boolean {
  if (typeof userId !== "string" || userId.trim().length === 0) return false;
  if (!result || typeof result !== "object") return false;
  const envelope = result as { data?: unknown; error?: unknown };
  if (envelope.error) return false;

  const data = envelope.data;
  if (!data || typeof data !== "object") return false;
  const { session, user } = data as { session?: unknown; user?: unknown };
  if (
    !session ||
    typeof session !== "object" ||
    !user ||
    typeof user !== "object"
  ) {
    return false;
  }

  const sessionId = (session as { id?: unknown }).id;
  const sessionUserId = (session as { userId?: unknown }).userId;
  const sessionUser = (user as { id?: unknown }).id;
  if (typeof sessionId !== "string" || sessionId.trim().length === 0) return false;
  if (typeof sessionUserId !== "string" || sessionUserId.trim().length === 0) return false;
  if (sessionUserId !== userId) return false;
  if (typeof sessionUser !== "string" || sessionUser !== userId) return false;
  return true;
}
