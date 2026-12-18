import type { Metadata } from "next";
import { DashboardOverview } from "@/components/dashboard/dashboard-overview";

export const metadata: Metadata = {
  title: "Customer Dashboard",
  description: "Manage your catering bookings, packages, and account.",
};

export default function CustomerDashboardPage() {
  return <DashboardOverview role="customer" />;
}
