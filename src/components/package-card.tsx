import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { buttonStyles } from "@/components/ui/button";
import type { CateringPackage } from "@/lib/packages";

const currency = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  maximumFractionDigits: 0,
});

interface PackageCardProps {
  item: CateringPackage;
  priority?: boolean;
}

export function PackageCard({ item, priority = false }: PackageCardProps) {
  const image = item.image || "/images/buffet-food.jpg";

  return (
    <Card className="group flex h-full flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-[0_24px_55px_-30px_rgba(36,26,18,0.5)]">
      <div className="relative aspect-[4/3] overflow-hidden bg-ink-100">
        <Image
          src={image}
          alt={item.name}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition duration-500 group-hover:scale-105"
          priority={priority}
          unoptimized={image.startsWith("http")}
        />
        {item.category ? (
          <div className="absolute left-4 top-4">
            <Badge className="bg-white/95 text-ink-800 ring-white/60">{item.category}</Badge>
          </div>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-semibold leading-snug text-ink-950">{item.name}</h3>
        <p className="mt-2 line-clamp-3 text-sm leading-6 text-ink-600">
          {item.description || "A thoughtfully prepared catering package for your event."}
        </p>

        <div className="mt-auto pt-5">
          <div className="flex items-center justify-between gap-3 border-t border-ink-100 pt-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-ink-500">Per person</p>
              <p className="text-lg font-bold text-brand-700">{currency.format(item.pricePerPerson)}</p>
            </div>
            <div className="flex items-center gap-1.5 text-sm text-ink-600">
              <Users className="h-4 w-4 text-sage-600" aria-hidden="true" />
              <span>{item.minimumGuests || 0}+ guests</span>
            </div>
          </div>

          <Link
            href={`/packages/${item.id}`}
            className={buttonStyles({ variant: "secondary", size: "sm", fullWidth: true, className: "mt-5" })}
          >
            View details
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            <span className="sr-only">for {item.name}</span>
          </Link>
        </div>
      </div>
    </Card>
  );
}
