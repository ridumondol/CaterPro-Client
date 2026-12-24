"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { toast } from "sonner";
import { newsletterSchema } from "@/lib/validation";
import { siteConfig } from "@/config/site";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const quickLinks = [
  { href: "/", label: "Home" },
  { href: "/packages", label: "Catering Services" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact" },
];

export function SiteFooter() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");

  const hasContactInfo = Boolean(
    siteConfig.contactEmail || siteConfig.contactPhone || siteConfig.contactAddress
  );

  const socialItems = [
    siteConfig.socialLinks.facebook
      ? { href: siteConfig.socialLinks.facebook, label: "CaterPro on Facebook", icon: "f" as const, className: "text-sm" }
      : null,
    siteConfig.socialLinks.instagram
      ? { href: siteConfig.socialLinks.instagram, label: "CaterPro on Instagram", icon: "IG" as const, className: "text-xs" }
      : null,
    siteConfig.socialLinks.x
      ? { href: siteConfig.socialLinks.x, label: "CaterPro on X", icon: "x" as const, className: "text-sm" }
      : null,
  ].filter((item): item is NonNullable<typeof item> => item !== null);

  function handleSubscribe(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = newsletterSchema.safeParse(email.trim());
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter a valid email address.");
      return;
    }
    setError("");
    toast.message("Newsletter signup is a UI preview and is not connected yet.");
    setEmail("");
  }

  return (
    <footer className="mt-auto border-t border-ink-100 bg-ink-950 text-ink-100">
      <div
        className={`container-shell grid gap-12 py-16 md:grid-cols-2 ${
          hasContactInfo ? "lg:grid-cols-4" : "lg:grid-cols-3"
        }`}
      >
        <div>
          <Brand inverse />
          <p className="mt-5 max-w-xs text-sm leading-7 text-ink-300">
            CaterPro connects customers with trusted catering teams so every celebration, meeting, and gathering is planned with confidence.
          </p>
          {socialItems.length > 0 ? (
            <div className="mt-6 flex items-center gap-3">
              {socialItems.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  aria-label={item.label}
                  className={`flex h-9 w-9 items-center justify-center rounded-full bg-white/10 font-bold text-white hover:bg-brand-600 ${item.className}`}
                >
                  {item.icon === "x" ? (
                    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 fill-current">
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                    </svg>
                  ) : (
                    item.icon
                  )}
                </a>
              ))}
            </div>
          ) : null}
        </div>

        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-white">Quick navigation</h2>
          <ul className="mt-5 space-y-3 text-sm text-ink-300">
            {quickLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="transition hover:text-white">{link.label}</Link>
              </li>
            ))}
          </ul>
        </div>

        {hasContactInfo ? (
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-white">Get in touch</h2>
            <ul className="mt-5 space-y-4 text-sm text-ink-300">
              {siteConfig.contactEmail ? (
                <li className="flex items-start gap-3">
                  <Mail className="mt-0.5 h-4 w-4 text-brand-300" aria-hidden="true" />
                  {siteConfig.contactEmail}
                </li>
              ) : null}
              {siteConfig.contactPhone ? (
                <li className="flex items-start gap-3">
                  <Phone className="mt-0.5 h-4 w-4 text-brand-300" aria-hidden="true" />
                  {siteConfig.contactPhone}
                </li>
              ) : null}
              {siteConfig.contactAddress ? (
                <li className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 text-brand-300" aria-hidden="true" />
                  {siteConfig.contactAddress}
                </li>
              ) : null}
            </ul>
          </div>
        ) : null}

        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-white">Newsletter</h2>
          <p className="mt-5 text-sm leading-7 text-ink-300">Event planning tips and new catering ideas, straight to your inbox.</p>
          <form onSubmit={handleSubscribe} className="mt-4 space-y-2" noValidate>
            <label htmlFor="newsletter-email" className="sr-only">Email address for newsletter</label>
            <Input
              id="newsletter-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              invalid={Boolean(error)}
              aria-describedby={error ? "newsletter-error" : undefined}
              className="border-white/15 bg-white/10 text-white placeholder:text-ink-400 focus:border-brand-300"
            />
            {error ? <p id="newsletter-error" className="text-xs text-red-300">{error}</p> : null}
            <Button type="submit" variant="accent" fullWidth>Subscribe</Button>
          </form>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-shell flex flex-col gap-2 py-6 text-xs text-ink-400 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} CaterPro. All rights reserved.</p>
          <p>Built for memorable events.</p>
        </div>
      </div>
    </footer>
  );
}
