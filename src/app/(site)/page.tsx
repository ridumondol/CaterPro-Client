import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CalendarCheck,
  ShieldCheck,
  Sparkles,
  UtensilsCrossed,
  WalletCards,
} from "lucide-react";
import { FeaturedPackages } from "@/components/featured-packages";
import { DynamicTestimonials } from "@/components/dynamic-testimonials";
import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";
import { buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const steps = [
  { title: "Explore packages", description: "Compare menus, guest minimums, and transparent per-person pricing." },
  { title: "Share your event", description: "Tell us the date, venue, guest count, and anything special you need." },
  { title: "Confirm your plan", description: "Review the server-calculated total before confirming your booking." },
  { title: "Enjoy your event", description: "Track progress and pay only after service completion." },
];

const categories = [
  { name: "Wedding Catering", image: "/images/wedding-catering.jpg", description: "Elegant menus for your big day." },
  { name: "Corporate Catering", image: "/images/corporate-catering.jpg", description: "Polished service for teams and events." },
  { name: "Birthday Catering", image: "/images/birthday-catering.jpg", description: "Celebratory spreads for every age." },
  { name: "Outdoor Events", image: "/images/outdoor-catering.jpg", description: "Fresh-air dining, beautifully delivered." },
  { name: "Family Gatherings", image: "/images/family-catering.jpg", description: "Comfort food for the people you love." },
];

const benefits = [
  { icon: BadgeCheck, title: "Verified partners", description: "Work with catering teams reviewed on the platform." },
  { icon: UtensilsCrossed, title: "Flexible packages", description: "Find options that fit your event style and guest count." },
  { icon: WalletCards, title: "Transparent pricing", description: "See fixed per-person prices with no hidden negotiation." },
  { icon: CalendarCheck, title: "Easy booking management", description: "Keep every request, status, and update in one place." },
  { icon: ShieldCheck, title: "Secure payments", description: "Pay after the service is completed and verified." },
];

export default function HomePage() {
  return (
    <>
      <section className="relative overflow-hidden bg-ink-950 text-white">
        <div className="absolute inset-0">
          <Image src="/images/hero-catering.jpg" alt="Beautifully arranged catering table at an event" fill priority sizes="100vw" className="object-cover opacity-55" />
          <div className="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/85 to-ink-950/25" />
        </div>
        <div className="container-shell relative flex min-h-[34rem] flex-col justify-center py-24 sm:py-28">
          <Reveal className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-brand-100 ring-1 ring-white/15">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Catering, beautifully organised
            </span>
            <h1 className="mt-6 text-balance text-4xl font-semibold leading-[1.1] tracking-tight sm:text-6xl">
              Great events start with the right catering.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-8 text-ink-100 sm:text-lg">
              CaterPro helps you discover trusted catering packages, compare menus and pricing, and manage every booking from one calm, clear place.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link href="/packages" className={buttonStyles({ size: "lg", className: "bg-brand-600 text-white hover:bg-brand-500" })}>
                Explore catering services
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/contact" className={buttonStyles({ variant: "secondary", size: "lg", className: "border-white/25 bg-white/10 text-white hover:bg-white/20" })}>
                Partner with CaterPro
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="container-shell py-20 sm:py-24">
        <Reveal>
          <SectionHeading
            eyebrow="Featured packages"
            title="A taste of what is waiting"
            description="Real packages published by catering managers will appear here as soon as they are available."
            action={<Link href="/packages" className={buttonStyles({ variant: "secondary" })}>View all packages</Link>}
          />
        </Reveal>
        <div className="mt-10">
          <FeaturedPackages />
        </div>
      </section>

      <section className="border-y border-ink-100 bg-white/70">
        <div className="container-shell py-20">
          <Reveal>
            <SectionHeading eyebrow="How it works" title="From plan to plate in four simple steps" align="center" />
          </Reveal>
          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, index) => (
              <Reveal key={step.title} delay={index * 0.07} className="h-full">
                <Card className="h-full p-6">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-sm font-bold text-brand-700">{index + 1}</span>
                  <h3 className="mt-5 text-base font-semibold text-ink-950">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-ink-600">{step.description}</p>
                </Card>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="container-shell py-20 sm:py-24">
        <Reveal>
          <SectionHeading eyebrow="Categories" title="Catering for every kind of gathering" description="Browse the styles of service that matter most to your event." />
        </Reveal>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category, index) => (
            <Reveal key={category.name} delay={index * 0.05} className="h-full">
              <Link href={`/packages?category=${encodeURIComponent(category.name)}`} className="block h-full">
                <Card className="group h-full overflow-hidden transition hover:-translate-y-1 hover:border-brand-200">
                  <div className="relative aspect-[16/10] overflow-hidden">
                    <Image src={category.image} alt={category.name} fill sizes="(max-width: 640px) 100vw, 33vw" className="object-cover transition duration-500 group-hover:scale-105" />
                  </div>
                  <div className="p-5">
                    <h3 className="text-lg font-semibold text-ink-950">{category.name}</h3>
                    <p className="mt-1.5 text-sm text-ink-600">{category.description}</p>
                  </div>
                </Card>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="bg-sage-50 py-20">
        <div className="container-shell grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <Reveal>
            <SectionHeading eyebrow="Why CaterPro" title="Less back-and-forth. More confidence." description="A focused platform built around the way catering actually works." />
          </Reveal>
          <div className="grid gap-4 sm:grid-cols-2">
            {benefits.map((benefit, index) => {
              const Icon = benefit.icon;
              return (
                <Reveal key={benefit.title} delay={index * 0.05} className="h-full">
                  <div className="flex h-full gap-4 rounded-2xl bg-white p-5 shadow-sm">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sage-100 text-sage-700">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold text-ink-950">{benefit.title}</h3>
                      <p className="mt-1 text-sm leading-6 text-ink-600">{benefit.description}</p>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      <DynamicTestimonials />

      <section className="container-shell pb-24">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl bg-brand-700 px-8 py-14 text-white sm:px-14">
            <Image src="/images/buffet-food.jpg" alt="Catering spread" fill sizes="100vw" className="object-cover opacity-20" />
            <div className="relative max-w-2xl">
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Run a catering business? Grow with CaterPro.</h2>
              <p className="mt-4 text-base leading-7 text-brand-50">Catering partners are onboarded through our team. Send us a message to discuss joining CaterPro and managing event requests from a dedicated dashboard.</p>
              <Link href="/contact" className={buttonStyles({ variant: "secondary", size: "lg", className: "mt-8 border-white/30 bg-white text-brand-700 hover:bg-brand-50" })}>
                Contact our partnerships team
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
