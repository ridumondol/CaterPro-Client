import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardSection } from "@/components/dashboard/dashboard-section";
import { Spinner } from "@/components/ui/spinner";

export const metadata: Metadata = {
  title: "Admin Workspace",
  description: "Admin dashboard section.",
};

async function AdminSectionContent({ params }: { params: Promise<{ section: string[] }> }) {
  const { section } = await params;
  return <DashboardSection role="admin" section={section} />;
}

export default function AdminSectionPage({
  params,
}: {
  params: Promise<{ section: string[] }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Spinner label="Loading admin section" className="text-brand-700" />
        </div>
      }
    >
      <AdminSectionContent params={params} />
    </Suspense>
  );
}
