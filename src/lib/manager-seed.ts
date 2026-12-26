import "server-only";

export const MANAGER_SEED_EMAIL = "riduenglishacademy@gmail.com";

interface SeedUser {
  id: string;
  email: string;
  role?: unknown;
  isActive?: unknown;
}

interface SeedAccount {
  id: string;
  providerId: string;
  accountId: string;
}

interface ManagerSeedAuth {
  api: {
    signUpEmail(input: {
      body: { name: string; email: string; password: string };
    }): Promise<{ user: SeedUser; token?: string }>;
    signInEmail(input: {
      body: { email: string; password: string };
    }): Promise<{ user: SeedUser; token?: string }>;
  };
  $context: Promise<{
    internalAdapter: {
      findUserByEmail(
        email: string,
        options: { includeAccounts: true },
      ): Promise<{ user: SeedUser; accounts: SeedAccount[] } | null>;
      updateUser(
        userId: string,
        updates: { role: string; isActive: boolean; emailVerified: boolean },
      ): Promise<unknown>;
      createAccount(account: {
        accountId: string;
        providerId: string;
        userId: string;
        password: string;
      }): Promise<unknown>;
      updateAccount(
        accountId: string,
        updates: { accountId: string; password: string },
      ): Promise<unknown>;
      deleteSession(token: string): Promise<void>;
    };
    password: { hash(password: string): Promise<string> };
  }>;
}

export async function seedManager(
  auth: ManagerSeedAuth,
  credentials: { name: string; password: string },
): Promise<SeedUser> {
  const context = await auth.$context;
  let existing = await context.internalAdapter.findUserByEmail(
    MANAGER_SEED_EMAIL,
    { includeAccounts: true },
  );

  if (!existing) {
    try {
      const signup = await auth.api.signUpEmail({
        body: {
          name: credentials.name,
          email: MANAGER_SEED_EMAIL,
          password: credentials.password,
        },
      });
      if (signup.token) {
        await context.internalAdapter.deleteSession(signup.token);
      }
    } catch (error) {
      existing = await context.internalAdapter.findUserByEmail(
        MANAGER_SEED_EMAIL,
        { includeAccounts: true },
      );
      if (!existing) throw error;
    }

    existing ??= await context.internalAdapter.findUserByEmail(
      MANAGER_SEED_EMAIL,
      { includeAccounts: true },
    );
  }

  if (!existing) {
    throw new Error("BetterAuth signup completed without creating the Manager user.");
  }

  const credentialAccounts = existing.accounts.filter(
    (account) => account.providerId === "credential",
  );
  if (credentialAccounts.length > 1) {
    throw new Error("Manager has multiple credential accounts; refusing an ambiguous update.");
  }

  const passwordHash = await context.password.hash(credentials.password);
  const credentialAccount = credentialAccounts[0];
  if (credentialAccount) {
    await context.internalAdapter.updateAccount(credentialAccount.id, {
      accountId: existing.user.id,
      password: passwordHash,
    });
  } else {
    await context.internalAdapter.createAccount({
      accountId: existing.user.id,
      providerId: "credential",
      userId: existing.user.id,
      password: passwordHash,
    });
  }

  await context.internalAdapter.updateUser(existing.user.id, {
    role: "manager",
    isActive: true,
    emailVerified: true,
  });

  const login = await auth.api.signInEmail({
    body: {
      email: MANAGER_SEED_EMAIL,
      password: credentials.password,
    },
  });

  try {
    if (
      login.user.role !== "manager" ||
      login.user.isActive !== true ||
      login.user.email !== MANAGER_SEED_EMAIL
    ) {
      throw new Error("BetterAuth sign-in did not return the expected active Manager account.");
    }
    return login.user;
  } finally {
    if (login.token) {
      await context.internalAdapter.deleteSession(login.token);
    }
  }
}
