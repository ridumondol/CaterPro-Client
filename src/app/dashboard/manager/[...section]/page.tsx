import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardSection } from "@/components/dashboard/dashboard-section";
import { Spinner } from "@/components/ui/spinner";

export const metadata: Metadata = {
  title: "Manager Workspace",
  description: "Catering manager dashboard section.",
};

async function ManagerSectionContent({ params }: { params: Promise<{ section: string[] }> }) {
  const { section } = await params;
  return <DashboardSection role="manager" section={section} />;
}

export default function ManagerSectionPage({
  params,
}: {
  params: Promise<{ section: string[] }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Spinner label="Loading manager section" className="text-brand-700" />
        </div>
      }
    >
      <ManagerSectionContent params={params} />
    </Suspense>
  );
}
