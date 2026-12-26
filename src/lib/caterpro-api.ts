"use client";

import {
  extractItemsFromPayload,
  toPaginatedPayload,
  type PaginatedPayload,
} from "./api-contracts";
import { apiFetch } from "./api";
import { buildAdminUsersQuery, parseAdminUsersPayload, type AdminUsersPage, type AdminUsersQueryParams } from "./admin-users";
import { unwrapPaginatedItems, unwrapPaginatedPage } from "./api-pagination";
import { clientEnv } from "./env";
import type { CateringPackage, MenuItem } from "./packages";
import type { UserRole } from "./roles";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function parseJson<T>(response: Response): Promise<T> {
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const msg =
      typeof (payload as Record<string, unknown>)?.message === "string"
        ? ((payload as Record<string, unknown>).message as string)
        : `Request failed with status ${response.status}`;
    throw new ApiError(msg, response.status);
  }
  const root = payload as Record<string, unknown>;
  return (root.data !== undefined ? root.data : payload) as T;
}

export interface CategoryRecord {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string | null;
  icon: string | null;
  isActive: boolean;
}

export interface BookingRecord {
  id: string;
  bookingCode?: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  managerId: string;
  packageId: string;
  packageName: string;
  packageImage?: string | null;
  packageDescription?: string;
  packagePricePerPerson: number;
  pricePerPerson?: number;
  minimumGuests?: number;
  menuSnapshot: MenuItem[];
  menuItems?: MenuItem[];
  managerSnapshot: {
    name: string;
    businessName: string;
    businessPhone: string | null;
    businessAddress: string | null;
  } | null;
  manager?: {
    name: string;
    businessName: string;
    businessPhone: string | null;
    businessAddress: string | null;
  } | null;
  eventType: string;
  eventDate: string;
  eventLocation: string;
  guestCount: number;
  specialRequirements: string;
  totalAmount: number;
  status: "Pending" | "Confirmed" | "Preparation" | "In Progress" | "Completed" | "Rejected" | "Cancelled";
  paymentStatus: "Unpaid" | "Awaiting Payment" | "Pending" | "Paid" | "Failed" | "Refunded";
  awaitingPayment?: boolean;
  transactionId?: string | null;
  rejectionReason: string | null;
  cancellationReason?: string | null;
  completedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type PaymentMethod = "Stripe" | "SSLCommerz";

export interface PaymentGatewayRecord {
  method: PaymentMethod;
  name: string;
  available: boolean;
  description: string;
}

function normalizeBookingRecord(raw: BookingRecord): BookingRecord {
  const pricePerPerson =
    typeof raw.packagePricePerPerson === "number"
      ? raw.packagePricePerPerson
      : typeof raw.pricePerPerson === "number"
        ? raw.pricePerPerson
        : 0;
  const menuSnapshot = Array.isArray(raw.menuSnapshot)
    ? raw.menuSnapshot
    : Array.isArray(raw.menuItems)
      ? raw.menuItems
      : [];
  const managerSnapshot = raw.managerSnapshot ?? raw.manager ?? null;

  return {
    ...raw,
    packageImage:
      typeof raw.packageImage === "string" && raw.packageImage.trim()
        ? raw.packageImage
        : null,
    packagePricePerPerson: pricePerPerson,
    menuSnapshot,
    managerSnapshot,
  };
}

export interface TransactionRecord {
  id: string;
  transactionId: string;
  bookingId: string;
  bookingCode: string;
  customerId: string;
  managerId: string;
  amount: number;
  currency: string;
  paymentMethod: "Stripe" | "SSLCommerz";
  status: "Pending" | "Paid" | "Failed" | "Refunded";
  gatewaySessionKey: string | null;
  gatewayUrl: string | null;
  failureReason: string | null;
  createdAt: string;
  updatedAt: string;
  paidAt: string | null;
}

export interface TransactionPage {
  items: TransactionRecord[];
  total: number;
  page: number;
  limit: number;
}

export interface ReviewRecord {
  id: string;
  bookingId: string;
  packageId: string;
  customerId: string;
  customerName: string;
  rating: number;
  comment: string;
  isFeatured: boolean;
  createdAt: string;
}

export interface AdminUserRecord {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  phone: string | null;
  address: string | null;
  businessName?: string | null;
  businessProfile?: {
    businessName?: string | null;
    description?: string | null;
    businessPhone?: string | null;
    businessAddress?: string | null;
    businessImage?: string | null;
    isVerified?: boolean;
  } | null;
  createdAt: string;
}

export type AdminUserPage = AdminUsersPage<AdminUserRecord>;

export interface ContactMessageRecord {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface PaymentGatewayRecord {
  method: "Stripe" | "SSLCommerz";
  name: string;
  available: boolean;
  description: string;
}

export interface PaymentInitiationResponse {
  gatewayUrl: string;
  transaction: TransactionRecord;
  booking: BookingRecord;
}

export interface PaymentVerificationResponse {
  transaction: TransactionRecord;
  booking: BookingRecord;
}

function paginationLimitSuffix(query: string, limit = 100): string {
  const params = new URLSearchParams(query);
  if (!params.has("limit")) params.set("limit", String(limit));
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export const caterproApi = {
  // Public
  async getActiveCategories(): Promise<CategoryRecord[]> {
    const res = await fetch(`${clientEnv.apiUrl}/categories/active`, { cache: "no-store" });
    return extractItemsFromPayload<CategoryRecord>(await parseJson<unknown>(res));
  },

  async getPublicReviews(packageId?: string): Promise<ReviewRecord[]> {
    const qs = packageId ? `?packageId=${encodeURIComponent(packageId)}` : "";
    const res = await fetch(`${clientEnv.apiUrl}/reviews${qs}`, { cache: "no-store" });
    return unwrapPaginatedItems<ReviewRecord>(await parseJson<unknown>(res));
  },

  // Profile
  async getMe(): Promise<Record<string, unknown>> {
    return parseJson(await apiFetch("/auth/me"));
  },

  async updateProfile(body: Record<string, unknown>): Promise<Record<string, unknown>> {
    return parseJson(
      await apiFetch("/users/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    );
  },

  async changePassword(body: { currentPassword: string; newPassword: string }): Promise<Record<string, unknown>> {
    return parseJson(
      await apiFetch("/auth/password-change", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    );
  },

  // Packages
  async getMyPackages(): Promise<CateringPackage[]> {
    return unwrapPaginatedItems<CateringPackage>(
      await parseJson<unknown>(await apiFetch("/packages/mine?limit=100")),
    );
  },

  async getAllPackagesAdmin(params?: { search?: string; category?: string; page?: number; limit?: number }): Promise<{ items: CateringPackage[]; total: number; page: number; limit: number }> {
    const sp = new URLSearchParams();
    if (params?.search?.trim()) sp.set("search", params.search.trim());
    if (params?.category) sp.set("category", params.category);
    sp.set("page", String(params?.page ?? 1));
    sp.set("limit", String(params?.limit ?? 100));
    return unwrapPaginatedPage<CateringPackage>(
      await parseJson<unknown>(await apiFetch(`/admin/packages?${sp.toString()}`)),
    );
  },

  async createPackage(body: Record<string, unknown>): Promise<CateringPackage> {
    return parseJson(
      await apiFetch("/packages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    );
  },

  async updatePackage(id: string, body: Record<string, unknown>): Promise<CateringPackage> {
    return parseJson(
      await apiFetch(`/packages/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    );
  },

  async deletePackage(id: string): Promise<unknown> {
    return parseJson(await apiFetch(`/packages/${id}`, { method: "DELETE" }));
  },

  // Bookings
  async getBookingsPage(query = ""): Promise<{ items: BookingRecord[]; total: number; page: number; limit: number }> {
    const suffix = query ? `?${query}` : "";
    const page = unwrapPaginatedPage<BookingRecord>(await parseJson<unknown>(await apiFetch(`/bookings${suffix}`)));
    return {
      ...page,
      items: page.items.map(normalizeBookingRecord),
    };
  },

  async getBookings(query = ""): Promise<BookingRecord[]> {
    if (query) {
      const page = await this.getBookingsPage(query);
      return page.items;
    }
    const first = await this.getBookingsPage("limit=100&page=1");
    const items = [...first.items];
    let pageNumber = 1;
    while (items.length < first.total && pageNumber < 50) {
      pageNumber += 1;
      const next = await this.getBookingsPage(`limit=100&page=${pageNumber}`);
      if (next.items.length === 0) break;
      items.push(...next.items);
    }
    return items;
  },

  async getBookingById(id: string): Promise<BookingRecord> {
    const booking = await parseJson<BookingRecord>(await apiFetch(`/bookings/${id}`));
    return normalizeBookingRecord(booking);
  },

  async createBooking(body: {
    packageId: string;
    eventType: string;
    eventDate: string;
    eventLocation: string;
    guestCount: number;
    specialRequirements?: string;
  }): Promise<BookingRecord> {
    const booking = await parseJson<BookingRecord>(
      await apiFetch("/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    );
    return normalizeBookingRecord(booking);
  },

  async cancelBooking(id: string): Promise<BookingRecord> {
    const booking = await parseJson<BookingRecord>(await apiFetch(`/bookings/${id}/cancel`, { method: "POST" }));
    return normalizeBookingRecord(booking);
  },

  async acceptBooking(id: string): Promise<BookingRecord> {
    const booking = await parseJson<BookingRecord>(await apiFetch(`/bookings/${id}/accept`, { method: "POST" }));
    return normalizeBookingRecord(booking);
  },

  async rejectBooking(id: string, reason: string): Promise<BookingRecord> {
    const booking = await parseJson<BookingRecord>(
      await apiFetch(`/bookings/${id}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      }),
    );
    return normalizeBookingRecord(booking);
  },

  async updateBookingStatus(
    id: string,
    status: "Confirmed" | "Preparation" | "In Progress" | "Completed",
  ): Promise<BookingRecord> {
    const booking = await parseJson<BookingRecord>(
      await apiFetch(`/bookings/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      }),
    );
    return normalizeBookingRecord(booking);
  },

  // Payments
  async getPaymentGateways(): Promise<PaymentGatewayRecord[]> {
    return unwrapPaginatedItems<PaymentGatewayRecord>(
      await parseJson<unknown>(await apiFetch("/payments/gateways")),
    );
  },

  async initiatePayment(bookingId: string, gateway?: PaymentMethod): Promise<{
    gatewayUrl: string;
    transaction: TransactionRecord;
    booking: BookingRecord;
  }> {
    const res = await parseJson<{
      gatewayUrl: string;
      transaction: TransactionRecord;
      booking: BookingRecord;
    }>(
      await apiFetch("/payments/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(gateway ? { bookingId, gateway } : { bookingId }),
      }),
    );
    return {
      ...res,
      booking: normalizeBookingRecord(res.booking),
    };
  },

  async verifyPayment(transactionId: string, valId?: string): Promise<{
    transaction: TransactionRecord;
    booking: BookingRecord;
  }> {
    const res = await parseJson<{
      transaction: TransactionRecord;
      booking: BookingRecord;
    }>(
      await apiFetch("/payments/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transactionId, valId }),
      }),
    );
    return {
      ...res,
      booking: normalizeBookingRecord(res.booking),
    };
  },

  async getTransactions(
    query?: string | { status?: string; bookingId?: string; page?: number; limit?: number },
  ): Promise<TransactionPage> {
    const sp = new URLSearchParams();
    if (typeof query === "string") {
      if (query) sp.set("status", query);
    } else if (query) {
      if (query.status) sp.set("status", query.status);
      if (query.bookingId) sp.set("bookingId", query.bookingId);
      if (query.page) sp.set("page", String(query.page));
      if (query.limit) sp.set("limit", String(query.limit));
    }
    const qs = sp.toString();
    return parseJson(await apiFetch(`/payments/transactions${qs ? `?${qs}` : ""}`));
  },

  async getAllTransactions(): Promise<TransactionRecord[]> {
    const first = await this.getTransactions({ page: 1, limit: 100 });
    const items = [...first.items];
    let pageNumber = 1;
    while (items.length < first.total && pageNumber < 50) {
      pageNumber += 1;
      const next = await this.getTransactions({ page: pageNumber, limit: 100 });
      if (next.items.length === 0) break;
      items.push(...next.items);
    }
    return items;
  },

  // Reviews
  async createReview(body: { bookingId: string; rating: number; comment: string }): Promise<ReviewRecord> {
    return parseJson(
      await apiFetch("/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    );
  },

  async deleteReview(id: string): Promise<unknown> {
    return parseJson(await apiFetch(`/reviews/${id}`, { method: "DELETE" }));
  },

  // Analytics
  async getCustomerAnalytics(): Promise<Record<string, unknown>> {
    return parseJson(await apiFetch("/analytics/customer"));
  },

  async getManagerAnalytics(): Promise<Record<string, unknown>> {
    return parseJson(await apiFetch("/analytics/manager"));
  },

  async getAdminAnalytics(): Promise<Record<string, unknown>> {
    return parseJson(await apiFetch("/analytics/admin"));
  },

  // AI Assistant
  async askAssistant(message: string): Promise<{ answer: string; packageIds?: string[]; groundedPackageIds?: string[] }> {
    return parseJson(
      await apiFetch("/ai/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      }),
    );
  },

  // Admin
  async getAdminUsersPage(params?: AdminUsersQueryParams): Promise<AdminUserPage> {
    const qs = buildAdminUsersQuery(params);
    const data = await parseJson<unknown>(await apiFetch(`/admin/users${qs}`));
    return parseAdminUsersPayload<AdminUserRecord>(data);
  },

  async getAdminUsers(params?: AdminUsersQueryParams): Promise<AdminUserRecord[]> {
    const page = await this.getAdminUsersPage(params);
    return page.items;
  },

  async createManager(body: {
    name: string;
    email: string;
    password: string;
    businessName: string;
    phone?: string;
  }): Promise<AdminUserRecord> {
    return parseJson(
      await apiFetch("/admin/managers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    );
  },

  async changeUserRole(id: string, role: UserRole): Promise<AdminUserRecord> {
    return parseJson(
      await apiFetch(`/admin/users/${id}/role`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      }),
    );
  },

  async changeUserStatus(id: string, isActive: boolean): Promise<AdminUserRecord> {
    return parseJson(
      await apiFetch(`/admin/users/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive }),
      }),
    );
  },

  async getAllCategoriesAdmin(): Promise<CategoryRecord[]> {
    return unwrapPaginatedItems<CategoryRecord>(
      await parseJson<unknown>(await apiFetch("/categories?limit=100")),
    );
  },

  async createCategory(body: {
    name: string;
    description: string;
    image?: string;
    icon?: string;
  }): Promise<CategoryRecord> {
    return parseJson(
      await apiFetch("/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    );
  },

  async updateCategory(id: string, body: Record<string, unknown>): Promise<CategoryRecord> {
    return parseJson(
      await apiFetch(`/categories/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    );
  },

  async deleteCategory(id: string): Promise<unknown> {
    return parseJson(await apiFetch(`/categories/${id}`, { method: "DELETE" }));
  },

  async getContactMessages(): Promise<ContactMessageRecord[]> {
    return unwrapPaginatedItems<ContactMessageRecord>(
      await parseJson<unknown>(await apiFetch("/contact?limit=100")),
    );
  },
};
