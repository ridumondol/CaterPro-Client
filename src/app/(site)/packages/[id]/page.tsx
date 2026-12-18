import type { Metadata } from "next";
import { PackageDetail } from "@/components/package-detail";

export const metadata: Metadata = {
  title: "Package Details",
  description: "See the menu, pricing, and catering partner details for a CaterPro package.",
};

export default async function PackageDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PackageDetail id={id} />;
}
