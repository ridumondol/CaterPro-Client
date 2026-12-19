import test from "node:test";
import assert from "node:assert/strict";

const normalizeApiBaseUrl = (raw) => (raw || "http://localhost:5000/api/v1").replace(/\/+$/, "");

const buildPackagesQuery = (params = {}) => {
  const search = new URLSearchParams();
  if (params.search) search.set("search", params.search);
  if (params.category) search.set("category", params.category);
  if (params.minPrice !== undefined) search.set("minPrice", String(params.minPrice));
  if (params.maxPrice !== undefined) search.set("maxPrice", String(params.maxPrice));
  if (params.sort) search.set("sort", params.sort);
  const qs = search.toString();
  return qs ? `?${qs}` : "";
};

test("normalizeApiBaseUrl strips trailing slashes and falls back to localhost", () => {
  assert.equal(normalizeApiBaseUrl(undefined), "http://localhost:5000/api/v1");
  assert.equal(normalizeApiBaseUrl("https://api.caterpro.example/api/v1/"), "https://api.caterpro.example/api/v1");
});

test("buildPackagesQuery serializes defined filter parameters", () => {
  assert.equal(buildPackagesQuery(), "");
  assert.equal(
    buildPackagesQuery({ search: "Wedding", minPrice: 250, sort: "price_asc" }),
    "?search=Wedding&minPrice=250&sort=price_asc",
  );
});
