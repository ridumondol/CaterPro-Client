"use client";

import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { caterproApi, type ReviewRecord } from "@/lib/caterpro-api";
import { Card } from "@/components/ui/card";

export function PackageReviews({ packageId }: { packageId: string }) {
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    caterproApi
      .getPublicReviews(packageId)
      .then((data) => {
        if (active) setReviews(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (active) setReviews([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [packageId]);

  if (loading) {
    return <p className="mt-4 text-sm text-ink-500">Loading reviews...</p>;
  }

  if (reviews.length === 0) {
    return <p className="mt-4 text-sm text-ink-600">No verified customer reviews for this package yet.</p>;
  }

  return (
    <div className="mt-5 grid gap-4 sm:grid-cols-2">
      {reviews.map((rev) => (
        <Card key={rev.id} className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-ink-950">{rev.customerName}</p>
            <div className="flex items-center gap-1 text-amber-500">
              <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span className="text-xs font-semibold text-ink-800">{rev.rating}/5</span>
            </div>
          </div>
          <p className="mt-2 text-sm leading-6 text-ink-600">{rev.comment}</p>
        </Card>
      ))}
    </div>
  );
}
