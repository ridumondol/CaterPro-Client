import type { Metadata } from "next";
import { DashboardSection } from "@/components/dashboard/dashboard-section";

export const metadata: Metadata = {
  title: "Manager Workspace",
  description: "Catering manager dashboard section.",
};

export default async function ManagerSectionPage({
  params,
}: {
  params: Promise<{ section: string[] }>;
}) {
  const { section } = await params;
  return <DashboardSection role="manager" section={section} />;
}
