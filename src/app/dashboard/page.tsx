import type { Metadata } from "next";
import { DashboardRedirect } from "@/components/dashboard/dashboard-redirect";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Open your role-specific CaterPro dashboard.",
};

export default function DashboardPage() {
  return <DashboardRedirect />;
}
