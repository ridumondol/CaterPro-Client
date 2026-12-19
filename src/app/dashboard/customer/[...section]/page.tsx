import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardSection } from "@/components/dashboard/dashboard-section";
import { Spinner } from "@/components/ui/spinner";

export const metadata: Metadata = {
  title: "Customer Workspace",
  description: "Customer dashboard section.",
};

async function CustomerSectionContent({ params }: { params: Promise<{ section: string[] }> }) {
  const { section } = await params;
  return <DashboardSection role="customer" section={section} />;
}

export default function CustomerSectionPage({
  params,
}: {
  params: Promise<{ section: string[] }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Spinner label="Loading customer section" className="text-brand-700" />
        </div>
      }
    >
      <CustomerSectionContent params={params} />
    </Suspense>
  );
}
