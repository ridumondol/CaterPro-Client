import type { Metadata } from "next";
import { Suspense } from "react";
import { PackageDetail } from "@/components/package-detail";
import { Spinner } from "@/components/ui/spinner";

export const metadata: Metadata = {
  title: "Package Details",
  description: "See the menu, pricing, and catering partner details for a CaterPro package.",
};

async function PackageDetailContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PackageDetail id={id} />;
}

export default function PackageDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Spinner label="Loading package details" className="text-brand-700" />
        </div>
      }
    >
      <PackageDetailContent params={params} />
    </Suspense>
  );
}
