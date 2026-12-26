"use client";

import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { siteConfig } from "@/config/site";
import { Brand } from "@/components/brand";

const quickLinks = [
  { href: "/", label: "Home" },
  { href: "/packages", label: "Catering Services" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact" },
];

export function SiteFooter() {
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
          <p className="mt-4 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-ink-300">
            Newsletter signup is not available yet. Please check back soon or{" "}
            <Link href="/contact" className="font-semibold text-white underline decoration-white/40 underline-offset-4 hover:decoration-white">
              contact our team
            </Link>
            .
          </p>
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
