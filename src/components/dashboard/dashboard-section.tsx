import { notFound } from "next/navigation";
import type { UserRole } from "@/lib/roles";
import { CustomerDashboardView } from "./customer-dashboard";
import { ManagerDashboardView } from "./manager-dashboard";
import { AdminDashboardView } from "./admin-dashboard";

const allowedSections: Record<UserRole, string[]> = {
  customer: ["packages", "bookings", "profile"],
  manager: ["packages", "bookings", "events", "payments", "profile"],
  admin: ["managers", "customers", "packages", "categories", "bookings", "transactions", "messages", "profile", "change-password"],
};

export function DashboardSection({ role, section }: { role: UserRole; section: string | string[] }) {
  const parts = Array.isArray(section) ? section : [section];
  const key = parts[0] ?? "";
  const detailId = parts[1];
  if (!allowedSections[role].includes(key)) {
    notFound();
  }
  if (role === "customer") return <CustomerDashboardView section={key} detailId={detailId} />;
  if (role === "manager") return <ManagerDashboardView section={key} />;
  return <AdminDashboardView section={key} />;
}
