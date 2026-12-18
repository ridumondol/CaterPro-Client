import type { Metadata } from "next";
import { DashboardOverview } from "@/components/dashboard/dashboard-overview";

export const metadata: Metadata = {
  title: "Catering Manager Dashboard",
  description: "Manage catering packages, booking requests, events, and revenue.",
};

export default function ManagerDashboardPage() {
  return <DashboardOverview role="manager" />;
}
