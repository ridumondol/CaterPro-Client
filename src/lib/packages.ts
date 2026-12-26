import { clientEnv } from "./env";

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  category: string;
  image: string | null;
}

export interface CateringPackage {
  id: string;
  name: string;
  description: string;
  image: string | null;
  category: string;
  categoryId?: string;
  pricePerPerson: number;
  minimumGuests: number;
  isAvailable: boolean;
  menuItems: MenuItem[];
  additionalInformation: string;
  manager: {
    name: string;
    businessName: string;
    businessPhone: string | null;
    businessAddress: string | null;
  } | null;
}

export interface PackageQuery {
  search?: string;
  category?: string;
  minPrice?: string;
  maxPrice?: string;
  sort?: "price_asc" | "price_desc";
  page?: number;
  limit?: number;
  featured?: boolean;
}

export interface PackageListResult {
  items: CateringPackage[];
  total: number;
  page: number;
  limit: number;
  unavailable: boolean;
  error: string | null;
}

export interface PackageDetailResult {
  item: CateringPackage | null;
  unavailable: boolean;
  notFound: boolean;
  error: string | null;
}

type UnknownRecord = Record<string, unknown>;

function asRecord(value: unknown): UnknownRecord | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as UnknownRecord)
    : null;
}

function firstString(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
  }
  return "";
}

function firstNumber(...values: unknown[]): number {
  for (const value of values) {
    const parsed = typeof value === "number" ? value : Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

function normalizeCategory(value: unknown): string {
  const record = asRecord(value);
  if (record) return firstString(record.name, record.slug, record.id);
  return firstString(value);
}

function normalizeMenu(value: unknown): MenuItem[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((raw, index) => {
    const item = asRecord(raw);
    if (!item) return [];
    const name = firstString(item.name, item.itemName, item.title);
    if (!name) return [];
    return [{
      id: firstString(item.id, item._id, `menu-${index + 1}`),
      name,
      description: firstString(item.description, item.shortDescription),
      category: normalizeCategory(item.category ?? item.foodCategory),
      image: firstString(item.image, item.imageUrl) || null,
    }];
  });
}

function normalizeManager(value: unknown): CateringPackage["manager"] {
  const record = asRecord(value);
  if (!record) return null;
  const business = asRecord(record.businessProfile);
  return {
    name: firstString(record.name),
    businessName: firstString(business?.businessName, record.businessName),
    businessPhone: firstString(business?.businessPhone, record.phone) || null,
    businessAddress: firstString(business?.businessAddress, record.address) || null,
  };
}

function normalizePackage(value: unknown): CateringPackage | null {
  const record = asRecord(value);
  if (!record) return null;
  const name = firstString(record.name, record.packageName, record.title);
  if (!name) return null;

  return {
    id: firstString(record.id, record._id),
    name,
    description: firstString(record.description, record.shortDescription),
    image: firstString(record.image, record.imageUrl, record.businessImage) || null,
    category: normalizeCategory(record.category ?? record.categoryId),
    categoryId: firstString(record.categoryId) || undefined,
    pricePerPerson: firstNumber(record.pricePerPerson, record.price, record.perPersonPrice),
    minimumGuests: firstNumber(record.minimumGuests, record.minimumGuestCount, record.minGuests),
    isAvailable: record.isAvailable === undefined ? true : Boolean(record.isAvailable),
    menuItems: normalizeMenu(record.menuItems ?? record.menu ?? record.items),
    additionalInformation: firstString(record.additionalInformation, record.additionalInfo),
    manager: normalizeManager(record.manager ?? record.managerInfo ?? record.business),
  };
}

function extractCollection(payload: unknown): { items: unknown[]; total: number | null } {
  const root = asRecord(payload);
  if (Array.isArray(payload)) return { items: payload, total: payload.length };
  if (!root) return { items: [], total: null };

  const candidates = [root.items, root.packages, root.results, root.data];
  for (const candidate of candidates) {
    const nested = asRecord(candidate);
    if (Array.isArray(candidate)) return { items: candidate, total: candidate.length };
    if (nested) {
      for (const key of ["items", "packages", "results", "docs"]) {
        if (Array.isArray(nested[key])) {
          return {
            items: nested[key] as unknown[],
            total: firstNumber(nested.total, nested.count, root.total, root.count) || null,
          };
        }
      }
    }
  }

  return { items: [], total: null };
}

function buildUrl(path: string, query?: PackageQuery): string {
  const url = new URL(`${clientEnv.apiUrl}${path}`);
  if (query) {
    const params = new URLSearchParams();
    if (query.search) params.set("search", query.search);
    if (query.category) params.set("category", query.category);
    if (query.minPrice) params.set("minPrice", query.minPrice);
    if (query.maxPrice) params.set("maxPrice", query.maxPrice);
    if (query.sort) params.set("sort", query.sort);
    if (query.page) params.set("page", String(query.page));
    if (query.limit) params.set("limit", String(query.limit));
    if (query.featured) params.set("featured", "true");
    url.search = params.toString();
  }
  return url.toString();
}

async function requestJson(url: string): Promise<{ status: number; payload: unknown } | null> {
  try {
    const response = await fetch(url, {
      headers: { accept: "application/json" },
      cache: "no-store",
    });
    if (!response.ok) return { status: response.status, payload: null };
    const payload = await response.json().catch(() => null);
    return { status: response.status, payload };
  } catch {
    return null;
  }
}

export async function getPackages(query: PackageQuery = {}): Promise<PackageListResult> {
  const page = query.page ?? 1;
  const limit = query.limit ?? 9;
  const result = await requestJson(buildUrl("/packages", { ...query, page, limit }));

  if (!result) {
    return { items: [], total: 0, page, limit, unavailable: true, error: "Unable to reach the package service." };
  }
  if (result.status === 404) {
    return { items: [], total: 0, page, limit, unavailable: true, error: null };
  }
  if (result.status !== 200) {
    return { items: [], total: 0, page, limit, unavailable: true, error: "Package service returned an error." };
  }

  const { items, total } = extractCollection(result.payload);
  const normalized = items.flatMap((raw) => {
    const item = normalizePackage(raw);
    return item ? [item] : [];
  });

  return {
    items: normalized,
    total: total ?? normalized.length,
    page,
    limit,
    unavailable: false,
    error: null,
  };
}

export async function getPackageById(id: string): Promise<PackageDetailResult> {
  if (!id) return { item: null, unavailable: false, notFound: true, error: null };
  const result = await requestJson(buildUrl(`/packages/${encodeURIComponent(id)}`));

  if (!result) {
    return { item: null, unavailable: true, notFound: false, error: "Unable to reach the package service." };
  }
  if (result.status === 404) {
    return { item: null, unavailable: false, notFound: true, error: null };
  }
  if (result.status !== 200) {
    return { item: null, unavailable: true, notFound: false, error: "Package service returned an error." };
  }

  const root = asRecord(result.payload);
  const raw = root?.data ?? root?.package ?? result.payload;
  const item = normalizePackage(raw);
  return { item, unavailable: false, notFound: !item, error: null };
}
