"use client";

import { useEffect, useState } from "react";
import { Quote } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";
import { clientEnv } from "@/lib/env";

interface Testimonial {
  id: string;
  name: string;
  role: string;
  quote: string;
}

function asTestimonial(value: unknown): Testimonial | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  const quote = typeof raw.quote === "string" ? raw.quote : typeof raw.comment === "string" ? raw.comment : typeof raw.message === "string" ? raw.message : "";
  const name = typeof raw.name === "string" ? raw.name : typeof raw.customerName === "string" ? raw.customerName : "";
  if (!quote || !name) return null;
  return {
    id: typeof raw.id === "string" ? raw.id : name,
    name,
    role: typeof raw.role === "string" ? raw.role : "CaterPro customer",
    quote,
  };
}

export function DynamicTestimonials() {
  const [items, setItems] = useState<Testimonial[]>([]);

  useEffect(() => {
    let active = true;
    fetch(`${clientEnv.apiUrl}/reviews?featured=true`, { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((payload) => {
        if (!active || !payload) return;
        const root = payload as Record<string, unknown>;
        const raw = Array.isArray(root) ? root : Array.isArray(root.data) ? root.data : Array.isArray(root.items) ? root.items : [];
        setItems(raw.flatMap((entry) => {
          const item = asTestimonial(entry);
          return item ? [item] : [];
        }));
      })
      .catch(() => {
        if (active) setItems([]);
      });
    return () => {
      active = false;
    };
  }, []);

  if (items.length === 0) return null;

  return (
    <section className="container-shell py-20">
      <Reveal>
        <SectionHeading eyebrow="Customer stories" title="What hosts are saying" align="center" />
      </Reveal>
      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {items.map((item) => (
          <Card key={item.id} className="p-6">
            <Quote className="h-6 w-6 text-brand-400" aria-hidden="true" />
            <p className="mt-4 text-sm leading-7 text-ink-700">“{item.quote}”</p>
            <p className="mt-5 text-sm font-semibold text-ink-950">{item.name}</p>
            <p className="text-xs text-ink-500">{item.role}</p>
          </Card>
        ))}
      </div>
    </section>
  );
}
