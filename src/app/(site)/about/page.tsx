import type { Metadata } from "next";
import Image from "next/image";
import { Award, HeartHandshake, WalletCards } from "lucide-react";
import { SectionHeading } from "@/components/ui/section-heading";
import { Card } from "@/components/ui/card";
import { buttonStyles } from "@/components/ui/button";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About Us",
  description: "Learn why CaterPro exists and how we make catering planning simpler.",
};

const values = [
  { icon: HeartHandshake, title: "People first", description: "We build tools that respect the time of hosts, guests, and catering teams." },
  { icon: WalletCards, title: "Clear pricing", description: "Fixed per-person prices and server-calculated totals keep surprises away." },
  { icon: Award, title: "Quality service", description: "We help great caterers present their work and deliver memorable events." },
];

export default function AboutPage() {
  return (
    <>
      <section className="container-shell py-16 sm:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-[1fr_1fr]">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-600">About CaterPro</p>
            <h1 className="mt-4 text-4xl font-semibold tracking-tight text-ink-950 sm:text-5xl">Catering coordination without the chaos.</h1>
            <p className="mt-6 text-base leading-8 text-ink-600">
              CaterPro was built around a simple observation: planning food for an event should not mean juggling messages, spreadsheets, and uncertain quotes. We bring discovery, booking, and progress tracking into one focused platform.
            </p>
            <p className="mt-4 text-base leading-8 text-ink-600">
              Customers can explore packages and submit requirements. Catering managers can publish menus and manage events. Administrators keep the platform healthy and trustworthy.
            </p>
            <Link href="/packages" className={`${buttonStyles({ size: "lg" })} mt-8`}>Explore catering services</Link>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-ink-100">
            <Image src="/images/buffet-food.jpg" alt="Catering team preparing a event spread" fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
          </div>
        </div>
      </section>

      <section className="border-y border-ink-100 bg-white/70 py-20">
        <div className="container-shell">
          <SectionHeading eyebrow="Our values" title="What guides every decision" align="center" />
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {values.map(({ icon: Icon, title, description }) => (
              <Card key={title} className="p-7">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><Icon className="h-5 w-5" aria-hidden="true" /></span>
                <h3 className="mt-5 text-lg font-semibold text-ink-950">{title}</h3>
                <p className="mt-2 text-sm leading-7 text-ink-600">{description}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
