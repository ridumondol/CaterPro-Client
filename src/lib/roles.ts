export type UserRole = "customer" | "manager" | "admin";

export const roleLabels: Record<UserRole, string> = {
  customer: "Customer",
  manager: "Catering Manager",
  admin: "Administrator",
};

export function normalizeRole(value: unknown): UserRole | null {
  if (value === "customer" || value === "manager" || value === "admin") {
    return value;
  }
  return null;
}

export function dashboardPathForRole(role: UserRole): string {
  return `/dashboard/${role}`;
}

export function isRole(role: unknown): role is UserRole {
  return normalizeRole(role) !== null;
}
