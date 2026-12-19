import { notFound } from "next/navigation";
import type { UserRole } from "@/lib/roles";
import { CustomerDashboardView } from "./customer-dashboard";
import { ManagerDashboardView } from "./manager-dashboard";
import { AdminDashboardView } from "./admin-dashboard";

const allowedSections: Record<UserRole, string[]> = {
  customer: ["packages", "bookings", "profile"],
  manager: ["packages", "bookings", "events", "payments", "profile"],
  admin: ["managers", "customers", "packages", "categories", "bookings", "transactions", "messages", "profile"],
};

export function DashboardSection({ role, section }: { role: UserRole; section: string | string[] }) {
  const key = Array.isArray(section) ? (section[0] ?? "") : section;
  if (!allowedSections[role].includes(key)) {
    notFound();
  }
  if (role === "customer") return <CustomerDashboardView section={key} />;
  if (role === "manager") return <ManagerDashboardView section={key} />;
  return <AdminDashboardView section={key} />;
}
