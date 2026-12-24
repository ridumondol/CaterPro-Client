import { unwrapPaginatedPage, type PaginatedPayload } from "./api-pagination.ts";

export interface AdminUsersQueryParams {
  role?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export type AdminUsersPage<T> = PaginatedPayload<T>;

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
  return unwrapPaginatedPage<T>(payload);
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
