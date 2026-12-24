export interface AdminUsersQueryParams {
  role?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface AdminUsersPage<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export type AdminCustomersViewState = "loading" | "error" | "empty" | "populated";

export function buildAdminUsersQuery(params: AdminUsersQueryParams = {}): string {
  const sp = new URLSearchParams();
  if (params.role) sp.set("role", params.role);
  if (params.search && params.search.trim()) sp.set("search", params.search.trim());
  if (params.page !== undefined) sp.set("page", String(params.page));
  if (params.limit !== undefined) sp.set("limit", String(params.limit));
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

export function parseAdminUsersPayload<T>(payload: unknown): AdminUsersPage<T> {
  const unwrapped =
    payload &&
    typeof payload === "object" &&
    "data" in payload &&
    (payload as { data?: unknown }).data !== undefined
      ? (payload as { data: unknown }).data
      : payload;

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

export function deriveAdminCustomersViewState(state: {
  loading: boolean;
  error: string | null;
  itemsCount: number;
}): AdminCustomersViewState {
  if (state.loading) return "loading";
  if (state.error) return "error";
  if (state.itemsCount === 0) return "empty";
  return "populated";
}
