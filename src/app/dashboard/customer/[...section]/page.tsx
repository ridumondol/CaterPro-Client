import type { Metadata } from "next";
import { DashboardSection } from "@/components/dashboard/dashboard-section";

export const metadata: Metadata = {
  title: "Customer Workspace",
  description: "Customer dashboard section.",
};

export default async function CustomerSectionPage({
  params,
}: {
  params: Promise<{ section: string[] }>;
}) {
  const { section } = await params;
  return <DashboardSection role="customer" section={section} />;
}
