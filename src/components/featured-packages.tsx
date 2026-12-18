"use client";

import { useEffect, useState } from "react";
import { PackageCard } from "@/components/package-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Spinner } from "@/components/ui/spinner";
import { getPackages, type CateringPackage } from "@/lib/packages";

type LoadState = "loading" | "ready" | "unavailable";

export function FeaturedPackages() {
  const [state, setState] = useState<LoadState>("loading");
  const [items, setItems] = useState<CateringPackage[]>([]);

  useEffect(() => {
    let active = true;
    getPackages({ featured: true, limit: 3 })
      .then((result) => {
        if (!active) return;
        setItems(result.items.slice(0, 3));
        setState(result.unavailable || result.error ? "unavailable" : "ready");
      })
      .catch(() => {
        if (active) setState("unavailable");
      });
    return () => {
      active = false;
    };
  }, []);

  if (state === "loading") {
    return (
      <div className="flex min-h-64 items-center justify-center rounded-2xl border border-ink-100 bg-white">
        <Spinner label="Loading featured catering packages" className="text-brand-700" />
      </div>
    );
  }

  if (state === "unavailable" || items.length === 0) {
    return (
      <EmptyState
        title="Featured packages are on their way"
        description="Once catering managers publish packages, the featured selections will appear here."
      />
    );
  }

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <PackageCard key={item.id} item={item} />
      ))}
    </div>
  );
}
