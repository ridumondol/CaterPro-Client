"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Building2, CalendarDays, MapPin, Phone, Users } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { dashboardPathForRole, normalizeRole } from "@/lib/roles";
import { getPackageById, type CateringPackage } from "@/lib/packages";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Spinner } from "@/components/ui/spinner";

const currency = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  maximumFractionDigits: 0,
});

type LoadState = "loading" | "ready" | "not-found" | "unavailable";

export function PackageDetail({ id }: { id: string }) {
  const router = useRouter();
  const { data } = authClient.useSession();
  const [state, setState] = useState<LoadState>("loading");
  const [item, setItem] = useState<CateringPackage | null>(null);

  useEffect(() => {
    let active = true;
    getPackageById(id).then((result) => {
      if (!active) return;
      setItem(result.item);
      if (result.notFound) setState("not-found");
      else if (result.unavailable || result.error) setState("unavailable");
      else setState("ready");
    });
    return () => {
      active = false;
    };
  }, [id]);

  function handleBook() {
    const role = normalizeRole(data?.user?.role);
    if (!data?.session) {
      router.push(`/login?next=${encodeURIComponent(`/packages/${id}`)}`);
      return;
    }
    const base = role ? dashboardPathForRole(role) : "/dashboard";
    router.push(`${base}/packages?package=${encodeURIComponent(id)}`);
  }

  if (state === "loading") {
    return (
      <div className="container-shell flex min-h-96 items-center justify-center py-20">
        <Spinner label="Loading package details" className="text-brand-700" />
      </div>
    );
  }

  if (state !== "ready" || !item) {
    return (
      <div className="container-shell py-20">
        <EmptyState
          title={state === "not-found" ? "Package not found" : "Package details are unavailable"}
          description={state === "not-found"
            ? "This package may have been removed or the link is incorrect."
            : "The package service could not be reached. Please try again shortly."}
          action={<Link href="/packages" className={buttonStyles({ variant: "primary" })}>Browse all packages</Link>}
        />
      </div>
    );
  }

  return (
    <div className="container-shell py-12 sm:py-16">
      <Link href="/packages" className="inline-flex items-center gap-2 text-sm font-medium text-ink-600 hover:text-brand-700">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to all packages
      </Link>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1.15fr_0.85fr]">
        <div>
          <div className="relative aspect-[16/10] overflow-hidden rounded-3xl bg-ink-100">
            <Image
              src={item.image || "/images/buffet-food.jpg"}
              alt={item.name}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 60vw"
              className="object-cover"
              unoptimized={Boolean(item.image?.startsWith("http"))}
            />
          </div>

          <section className="mt-10">
            <h2 className="text-xl font-semibold text-ink-950">What is included</h2>
            {item.menuItems.length === 0 ? (
              <p className="mt-3 text-sm text-ink-600">Menu details will be published with this package.</p>
            ) : (
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {item.menuItems.map((menu) => (
                  <Card key={menu.id} className="flex gap-4 overflow-hidden p-4">
                    <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-ink-100">
                      <Image
                        src={menu.image || "/images/buffet-food.jpg"}
                        alt={menu.name}
                        fill
                        sizes="80px"
                        className="object-cover"
                        unoptimized={Boolean(menu.image?.startsWith("http"))}
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink-950">{menu.name}</p>
                      {menu.category ? <Badge className="mt-1.5">{menu.category}</Badge> : null}
                      <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-ink-600">{menu.description}</p>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </section>

          {item.additionalInformation ? (
            <section className="mt-10">
              <h2 className="text-xl font-semibold text-ink-950">Additional information</h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-7 text-ink-600">{item.additionalInformation}</p>
            </section>
          ) : null}
        </div>

        <div className="space-y-6">
          <Card className="p-6 sm:p-7">
            {item.category ? <Badge>{item.category}</Badge> : null}
            <h1 className="mt-4 text-3xl font-semibold tracking-tight text-ink-950">{item.name}</h1>
            <p className="mt-3 text-sm leading-7 text-ink-600">{item.description}</p>

            <div className="mt-6 flex items-end justify-between border-t border-ink-100 pt-6">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-ink-500">Price per person</p>
                <p className="mt-1 text-2xl font-bold text-brand-700">{currency.format(item.pricePerPerson)}</p>
              </div>
              <div className="flex items-center gap-2 text-sm text-ink-600">
                <Users className="h-4 w-4 text-sage-600" aria-hidden="true" />
                {item.minimumGuests}+ guests
              </div>
            </div>

            <Button fullWidth size="lg" className="mt-6" onClick={handleBook}>
              Book this package
            </Button>
            <p className="mt-3 text-center text-xs text-ink-500">Final pricing is calculated by the server from the guest count.</p>
          </Card>

          <Card className="p-6">
            <h2 className="flex items-center gap-2 text-base font-semibold text-ink-950">
              <Building2 className="h-4 w-4 text-brand-600" aria-hidden="true" />
              Catering partner
            </h2>
            {item.manager ? (
              <div className="mt-4 space-y-3 text-sm text-ink-600">
                <p className="font-medium text-ink-900">{item.manager.businessName || item.manager.name || "CaterPro catering partner"}</p>
                {item.manager.businessPhone ? (
                  <p className="flex items-center gap-2"><Phone className="h-4 w-4 text-ink-400" aria-hidden="true" />{item.manager.businessPhone}</p>
                ) : null}
                {item.manager.businessAddress ? (
                  <p className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 text-ink-400" aria-hidden="true" />{item.manager.businessAddress}</p>
                ) : null}
              </div>
            ) : (
              <p className="mt-3 text-sm text-ink-600">Partner details will appear here once published.</p>
            )}
          </Card>

          <div className="rounded-2xl bg-sage-50 p-6 text-sm leading-7 text-sage-800">
            <p className="flex items-center gap-2 font-semibold"><CalendarDays className="h-4 w-4" aria-hidden="true" /> Pay after service</p>
            <p className="mt-2">You can submit a request without payment. Payment becomes available only after the catering team marks the event complete.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
