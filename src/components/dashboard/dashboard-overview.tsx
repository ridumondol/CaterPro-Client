import type { UserRole } from "@/lib/roles";
import { CustomerDashboardView } from "./customer-dashboard";
import { ManagerDashboardView } from "./manager-dashboard";
import { AdminDashboardView } from "./admin-dashboard";

export function DashboardOverview({ role }: { role: UserRole }) {
  if (role === "customer") return <CustomerDashboardView section="overview" />;
  if (role === "manager") return <ManagerDashboardView section="overview" />;
  return <AdminDashboardView section="overview" />;
}
