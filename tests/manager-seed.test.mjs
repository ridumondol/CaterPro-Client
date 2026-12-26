import assert from "node:assert/strict";
import test from "node:test";
import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { MANAGER_SEED_EMAIL, seedManager } from "../src/lib/manager-seed.ts";

const managerPassword = "ManagerSeedPass123!";
const customerPassword = "CustomerPass123!";
const adminPassword = "AdminPass123!";

function createTestAuth() {
  const database = {
    user: [],
    account: [],
    session: [],
    verification: [],
    jwks: [],
  };
  const auth = betterAuth({
    baseURL: "http://localhost:3000",
    secret: "test-secret-with-more-than-thirty-two-characters",
    database: memoryAdapter(database),
    emailAndPassword: { enabled: true },
    user: {
      additionalFields: {
        role: {
          type: "string",
          required: false,
          defaultValue: "customer",
          input: false,
        },
        isActive: {
          type: "boolean",
          required: false,
          defaultValue: true,
          input: false,
        },
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => ({
            data: { ...user, role: "customer", isActive: true },
          }),
        },
      },
    },
  });
  return { auth, database };
}

async function createUser(auth, email, password, role = "customer") {
  const { user } = await auth.api.signUpEmail({
    body: { name: role, email, password },
  });
  if (role !== "customer") {
    const context = await auth.$context;
    await context.internalAdapter.updateUser(user.id, { role });
  }
}

test("Manager seed creates a BetterAuth credential and authenticates as an active Manager", async () => {
  const { auth, database } = createTestAuth();

  const manager = await seedManager(auth, {
    name: "CaterPro Manager",
    password: managerPassword,
  });

  assert.equal(manager.email, MANAGER_SEED_EMAIL);
  assert.equal(manager.role, "manager");
  assert.equal(manager.isActive, true);
  await seedManager(auth, {
    name: "CaterPro Manager",
    password: managerPassword,
  });
  assert.equal(database.user.length, 1);
  assert.equal(database.account.length, 1);
  assert.equal(database.session.length, 0);
  assert.notEqual(database.account[0].password, managerPassword);

  await assert.rejects(
    auth.api.signInEmail({
      body: { email: MANAGER_SEED_EMAIL, password: "WrongPass123!" },
    }),
  );
});

test("Manager seed repairs an existing role and password without duplicating accounts", async () => {
  const { auth, database } = createTestAuth();
  await createUser(auth, MANAGER_SEED_EMAIL, "OldManagerPass123!");
  database.account[0].accountId = MANAGER_SEED_EMAIL;

  const manager = await seedManager(auth, {
    name: "CaterPro Manager",
    password: managerPassword,
  });

  assert.equal(manager.role, "manager");
  assert.equal(manager.isActive, true);
  assert.equal(database.user.length, 1);
  assert.equal(database.account.length, 1);
  assert.equal(database.account[0].accountId, manager.id);
  await assert.rejects(
    auth.api.signInEmail({
      body: { email: MANAGER_SEED_EMAIL, password: "OldManagerPass123!" },
    }),
  );
  const login = await auth.api.signInEmail({
    body: { email: MANAGER_SEED_EMAIL, password: managerPassword },
  });
  assert.equal(login.user.role, "manager");
});

test("Manager seeding leaves existing Customer and Admin credentials usable", async () => {
  const { auth } = createTestAuth();
  await createUser(auth, "customer@example.test", customerPassword);
  await createUser(auth, "admin@example.test", adminPassword, "admin");

  await seedManager(auth, {
    name: "CaterPro Manager",
    password: managerPassword,
  });

  const customerLogin = await auth.api.signInEmail({
    body: { email: "customer@example.test", password: customerPassword },
  });
  const adminLogin = await auth.api.signInEmail({
    body: { email: "admin@example.test", password: adminPassword },
  });
  assert.equal(customerLogin.user.role, "customer");
  assert.equal(adminLogin.user.role, "admin");
});
