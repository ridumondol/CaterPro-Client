import { DashboardShell } from "@/components/dashboard-shell";

export default function ManagerDashboardLayout({ children }: { children: React.ReactNode }) {
  return <DashboardShell>{children}</DashboardShell>;
}
