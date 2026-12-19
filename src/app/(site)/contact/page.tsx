import type { Metadata } from "next";
import { Mail, MapPin, Phone } from "lucide-react";
import { ContactForm } from "@/components/contact-form";
import { Card } from "@/components/ui/card";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Get in touch with the CaterPro team.",
};

export default function ContactPage() {
  const hasContactInfo = Boolean(
    siteConfig.contactEmail || siteConfig.contactPhone || siteConfig.contactAddress
  );

  return (
    <div className="container-shell py-16 sm:py-24">
      <div className="max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-600">Contact</p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight text-ink-950 sm:text-5xl">Let&apos;s talk about your next event.</h1>
        <p className="mt-4 text-base leading-7 text-ink-600">Questions about packages, partnerships, or your account? Send us a note and we will point you in the right direction.</p>
      </div>

      <div className="mt-12 grid gap-8 lg:grid-cols-[1.4fr_0.6fr]">
        <Card className="p-6 sm:p-8">
          <ContactForm />
        </Card>
        {hasContactInfo ? (
          <div className="space-y-4">
            {siteConfig.contactEmail ? (
              <Card className="p-6">
                <p className="flex items-center gap-3 text-sm font-semibold text-ink-950"><Mail className="h-4 w-4 text-brand-600" aria-hidden="true" />Email</p>
                <p className="mt-2 text-sm text-ink-600">{siteConfig.contactEmail}</p>
              </Card>
            ) : null}
            {siteConfig.contactPhone ? (
              <Card className="p-6">
                <p className="flex items-center gap-3 text-sm font-semibold text-ink-950"><Phone className="h-4 w-4 text-brand-600" aria-hidden="true" />Phone</p>
                <p className="mt-2 text-sm text-ink-600">{siteConfig.contactPhone}</p>
              </Card>
            ) : null}
            {siteConfig.contactAddress ? (
              <Card className="p-6">
                <p className="flex items-center gap-3 text-sm font-semibold text-ink-950"><MapPin className="h-4 w-4 text-brand-600" aria-hidden="true" />Office</p>
                <p className="mt-2 text-sm text-ink-600">{siteConfig.contactAddress}</p>
              </Card>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
