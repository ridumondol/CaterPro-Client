export interface AuthHandlerCache<THandlers> {
  getHandlers(): Promise<THandlers>;
  clear(): void;
}

/**
 * Caches auth route handlers by the identity of the active BetterAuth instance.
 * If the auth lifecycle closes or recreates its instance, the stale handlers
 * are discarded instead of continuing to point at a closed MongoDB client.
 */
export function createAuthHandlerCache<TAuth, THandlers>(
  getAuth: () => Promise<TAuth>,
  createHandlers: (auth: TAuth) => THandlers,
): AuthHandlerCache<THandlers> {
  let cached: { auth: TAuth; handlers: THandlers } | null = null;

  return {
    async getHandlers(): Promise<THandlers> {
      const auth = await getAuth();
      if (cached && cached.auth === auth) {
        return cached.handlers;
      }
      const handlers = createHandlers(auth);
      if (cached?.auth === auth) {
        return cached.handlers;
      }
      cached = { auth, handlers };
      return handlers;
    },
    clear(): void {
      cached = null;
    },
  };
}
