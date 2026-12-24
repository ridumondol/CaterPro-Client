"use client";

import { apiFetch } from "./api";
import { buildAdminUsersQuery, parseAdminUsersPayload, type AdminUsersPage, type AdminUsersQueryParams } from "./admin-users";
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
  customerId: string;
  customerName: string;
  customerEmail: string;
  managerId: string;
  packageId: string;
  packageName: string;
  packagePricePerPerson: number;
  menuSnapshot: MenuItem[];
  managerSnapshot: {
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
  rejectionReason: string | null;
  createdAt: string;
  updatedAt: string;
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

export const caterproApi = {
  // Public
  async getActiveCategories(): Promise<CategoryRecord[]> {
    const res = await fetch(`${clientEnv.apiUrl}/categories/active`, { cache: "no-store" });
    return parseJson<CategoryRecord[]>(res);
  },

  async getPublicReviews(packageId?: string): Promise<ReviewRecord[]> {
    const qs = packageId ? `?packageId=${encodeURIComponent(packageId)}` : "";
    const res = await fetch(`${clientEnv.apiUrl}/reviews${qs}`, { cache: "no-store" });
    return parseJson<ReviewRecord[]>(res);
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
    return parseJson(await apiFetch("/packages/mine"));
  },

  async getAllPackagesAdmin(): Promise<{ items: CateringPackage[]; total: number }> {
    return parseJson(await apiFetch("/packages?limit=100"));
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
  async getBookings(query = ""): Promise<BookingRecord[]> {
    const suffix = query ? `?${query}` : "";
    return parseJson(await apiFetch(`/bookings${suffix}`));
  },

  async getBookingById(id: string): Promise<BookingRecord> {
    return parseJson(await apiFetch(`/bookings/${id}`));
  },

  async createBooking(body: {
    packageId: string;
    eventType: string;
    eventDate: string;
    eventLocation: string;
    guestCount: number;
    specialRequirements?: string;
  }): Promise<BookingRecord> {
    return parseJson(
      await apiFetch("/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    );
  },

  async cancelBooking(id: string): Promise<BookingRecord> {
    return parseJson(await apiFetch(`/bookings/${id}/cancel`, { method: "POST" }));
  },

  async acceptBooking(id: string): Promise<BookingRecord> {
    return parseJson(await apiFetch(`/bookings/${id}/accept`, { method: "POST" }));
  },

  async rejectBooking(id: string, reason: string): Promise<BookingRecord> {
    return parseJson(
      await apiFetch(`/bookings/${id}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      }),
    );
  },

  async updateBookingStatus(
    id: string,
    status: "Confirmed" | "Preparation" | "In Progress" | "Completed",
  ): Promise<BookingRecord> {
    return parseJson(
      await apiFetch(`/bookings/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      }),
    );
  },

  // Payments
  async initiatePayment(bookingId: string): Promise<{
    gatewayUrl: string;
    transaction: TransactionRecord;
    booking: BookingRecord;
  }> {
    return parseJson(
      await apiFetch("/payments/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId }),
      }),
    );
  },

  async verifyPayment(transactionId: string, valId?: string): Promise<{
    transaction: TransactionRecord;
    booking: BookingRecord;
  }> {
    return parseJson(
      await apiFetch("/payments/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transactionId, valId }),
      }),
    );
  },

  async getTransactions(status?: string): Promise<TransactionPage> {
    const qs = status ? `?status=${encodeURIComponent(status)}` : "";
    return parseJson(await apiFetch(`/payments/transactions${qs}`));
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
    return parseJson(await apiFetch("/categories"));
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
    return parseJson(await apiFetch("/contact"));
  },
};
