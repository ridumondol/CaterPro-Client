import type { Metadata } from "next";
import { DashboardOverview } from "@/components/dashboard/dashboard-overview";

export const metadata: Metadata = {
  title: "Admin Dashboard",
  description: "Monitor and manage the CaterPro platform.",
};

export default function AdminDashboardPage() {
  return <DashboardOverview role="admin" />;
}
