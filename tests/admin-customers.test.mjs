import test from "node:test";
import assert from "node:assert/strict";
import {
  buildAdminUsersQuery,
  deriveAdminCustomersViewState,
  parseAdminUsersPayload,
} from "../src/lib/admin-users.ts";

test("buildAdminUsersQuery serializes role, search, page, and limit", () => {
  assert.equal(buildAdminUsersQuery(), "");
  assert.equal(
    buildAdminUsersQuery({ role: "customer", search: "  ayesha  ", page: 2, limit: 20 }),
    "?role=customer&search=ayesha&page=2&limit=20",
  );
  assert.equal(buildAdminUsersQuery({ search: "   " }), "");
});

test("parseAdminUsersPayload unwraps Express data envelope and paginated payload", () => {
  const sampleUsers = [
    { id: "u1", name: "Customer One", email: "c1@example.test", role: "customer", isActive: true },
    { id: "u2", name: "Customer Two", email: "c2@example.test", role: "customer", isActive: true },
    { id: "u3", name: "Customer Three", email: "c3@example.test", role: "customer", isActive: true },
  ];

  // Raw server envelope { success, message, data: { items, total, page, limit } }
  const fromEnvelope = parseAdminUsersPayload({
    success: true,
    message: "Users retrieved",
    data: { items: sampleUsers, total: 3, page: 1, limit: 20 },
  });
  assert.equal(fromEnvelope.items.length, 3);
  assert.equal(fromEnvelope.total, 3);
  assert.equal(fromEnvelope.page, 1);
  assert.equal(fromEnvelope.limit, 20);

  // Already-unwrapped parseJson result { items, total, page, limit }
  const fromData = parseAdminUsersPayload({ items: sampleUsers, total: 3, page: 2, limit: 2 });
  assert.equal(fromData.items.length, 3);
  assert.equal(fromData.total, 3);
  assert.equal(fromData.page, 2);
  assert.equal(fromData.limit, 2);

  // Genuine empty result
  const empty = parseAdminUsersPayload({ items: [], total: 0, page: 1, limit: 20 });
  assert.deepEqual(empty, { items: [], total: 0, page: 1, limit: 20 });
});

test("deriveAdminCustomersViewState distinguishes loading, error, empty, and populated states", () => {
  assert.equal(
    deriveAdminCustomersViewState({ loading: true, error: null, itemsCount: 0 }),
    "loading",
  );
  // API failure must show error state, never "No users found"
  assert.equal(
    deriveAdminCustomersViewState({ loading: false, error: "Authentication required", itemsCount: 0 }),
    "error",
  );
  assert.equal(
    deriveAdminCustomersViewState({ loading: false, error: null, itemsCount: 0 }),
    "empty",
  );
  assert.equal(
    deriveAdminCustomersViewState({ loading: false, error: null, itemsCount: 3 }),
    "populated",
  );
});
