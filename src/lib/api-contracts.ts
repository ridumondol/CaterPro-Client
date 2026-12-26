export interface PaginatedPayload<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

/** Unwraps the standard `{ success, data }` API envelope when present. */
export function unwrapDataEnvelope(payload: unknown): unknown {
  if (
    payload &&
    typeof payload === "object" &&
    !Array.isArray(payload) &&
    "data" in payload &&
    (payload as { data?: unknown }).data !== undefined
  ) {
    return (payload as { data: unknown }).data;
  }
  return payload;
}

/** Normalizes raw arrays or paginated `{ items, total, page, limit }` payloads. */
export function toPaginatedPayload<T>(payload: unknown, fallbackLimit = 20): PaginatedPayload<T> {
  const unwrapped = unwrapDataEnvelope(payload);

  if (Array.isArray(unwrapped)) {
    return {
      items: unwrapped as T[],
      total: unwrapped.length,
      page: 1,
      limit: unwrapped.length || fallbackLimit,
    };
  }

  if (unwrapped && typeof unwrapped === "object") {
    const record = unwrapped as {
      items?: unknown;
      total?: unknown;
      page?: unknown;
      limit?: unknown;
    };
    const items = Array.isArray(record.items) ? (record.items as T[]) : [];
    const total = typeof record.total === "number" ? record.total : items.length;
    const page = typeof record.page === "number" && record.page > 0 ? record.page : 1;
    const limit = typeof record.limit === "number" && record.limit > 0 ? record.limit : items.length || fallbackLimit;
    return { items, total, page, limit };
  }

  return { items: [], total: 0, page: 1, limit: fallbackLimit };
}

/** Extracts a list from either a raw array, a paginated object, or an envelope. */
export function extractItemsFromPayload<T>(payload: unknown, fallbackLimit = 20): T[] {
  return toPaginatedPayload<T>(payload, fallbackLimit).items;
}
