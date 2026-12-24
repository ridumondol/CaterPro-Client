import type { Metadata } from "next";
import { Suspense } from "react";
import { PackagesBrowser } from "@/components/packages-browser";
import { Spinner } from "@/components/ui/spinner";

export const metadata: Metadata = {
  title: "Catering Packages",
  description: "Explore catering packages, compare menus, and find the right fit for your event.",
};

export default function PackagesPage() {
  return (
    <div className="bg-ink-50/60">
      <div className="container-shell py-14 sm:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-600">Catering services</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-ink-950 sm:text-5xl">Find the perfect package</h1>
          <p className="mt-4 text-base leading-7 text-ink-600">
            Search live packages, filter by category and price, and open a package to see exactly what is included.
          </p>
        </div>
        <div className="mt-12">
          <Suspense fallback={<div className="flex min-h-72 items-center justify-center"><Spinner /></div>}>
            <PackagesBrowser />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
