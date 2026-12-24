import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  unwrapDataEnvelope,
  unwrapPaginatedItems,
  unwrapPaginatedPage,
} from "../src/lib/api-pagination.ts";

test("unwrapDataEnvelope extracts nested data or returns payload directly", () => {
  assert.deepEqual(unwrapDataEnvelope({ success: true, data: { id: "1" } }), { id: "1" });
  assert.deepEqual(unwrapDataEnvelope({ id: "2" }), { id: "2" });
});

test("unwrapPaginatedItems extracts items from Express paginated envelopes", () => {
  const records = [{ id: "a" }, { id: "b" }];
  assert.deepEqual(
    unwrapPaginatedItems({ success: true, data: { items: records, total: 2, page: 1, limit: 20 } }),
    records,
  );
  assert.deepEqual(
    unwrapPaginatedItems({ items: records, total: 2, page: 1, limit: 20 }),
    records,
  );
  assert.deepEqual(unwrapPaginatedItems(records), records);
  assert.deepEqual(unwrapPaginatedItems({ items: [], total: 0, page: 1, limit: 20 }), []);
});

test("unwrapPaginatedPage preserves pagination metadata", () => {
  const page = unwrapPaginatedPage({
    items: [{ id: "1" }],
    total: 15,
    page: 2,
    limit: 10,
  });
  assert.deepEqual(page, {
    items: [{ id: "1" }],
    total: 15,
    page: 2,
    limit: 10,
  });
});

test("caterpro-api uses paginated unwrapping for all list endpoints and normalizes bookings", async () => {
  const source = await readFile(
    new URL("../src/lib/caterpro-api.ts", import.meta.url),
    "utf8",
  );
  assert.match(source, /unwrapPaginatedItems<ReviewRecord>/);
  assert.match(source, /unwrapPaginatedItems<CateringPackage>/);
  assert.match(source, /unwrapPaginatedPage<BookingRecord>/);
  assert.match(source, /unwrapPaginatedItems<CategoryRecord>/);
  assert.match(source, /unwrapPaginatedItems<ContactMessageRecord>/);
  assert.match(source, /normalizeBookingRecord/);
  assert.match(source, /\/admin\/packages/);
});

test("error boundaries wire Next.js reset prop instead of undefined retry", async () => {
  for (const rel of ["../src/app/error.tsx", "../src/app/dashboard/error.tsx", "../src/app/global-error.tsx"]) {
    const source = await readFile(new URL(rel, import.meta.url), "utf8");
    assert.match(source, /onClick=\{reset\}/);
    assert.doesNotMatch(source, /onClick=\{retry\}/);
  }
});
