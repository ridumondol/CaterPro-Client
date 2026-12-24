export interface PaginatedPayload<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export function unwrapDataEnvelope(payload: unknown): unknown {
  if (
    payload &&
    typeof payload === "object" &&
    "data" in payload &&
    (payload as { data?: unknown }).data !== undefined
  ) {
    return (payload as { data: unknown }).data;
  }
  return payload;
}

export function unwrapPaginatedPage<T>(payload: unknown): PaginatedPayload<T> {
  const unwrapped = unwrapDataEnvelope(payload);

  if (Array.isArray(unwrapped)) {
    return {
      items: unwrapped as T[],
      total: unwrapped.length,
      page: 1,
      limit: unwrapped.length || 20,
    };
  }

  if (unwrapped && typeof unwrapped === "object") {
    const obj = unwrapped as {
      items?: unknown;
      total?: unknown;
      page?: unknown;
      limit?: unknown;
    };
    const items = Array.isArray(obj.items) ? (obj.items as T[]) : [];
    const total = typeof obj.total === "number" ? obj.total : items.length;
    const page = typeof obj.page === "number" && obj.page >= 1 ? obj.page : 1;
    const limit = typeof obj.limit === "number" && obj.limit >= 1 ? obj.limit : 20;
    return { items, total, page, limit };
  }

  return { items: [], total: 0, page: 1, limit: 20 };
}

export function unwrapPaginatedItems<T>(payload: unknown): T[] {
  return unwrapPaginatedPage<T>(payload).items;
}
