"use client";

import { StatusDistributionChart } from "@/components/dashboard/analytics-charts";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Bot, Send } from "lucide-react";
import {
  ApiError,
  caterproApi,
  type BookingRecord,
  type PaymentGatewayRecord,
} from "@/lib/caterpro-api";
import { PackagesBrowser } from "@/components/packages-browser";
import { CustomerBookingsSection } from "@/components/dashboard/customer-bookings";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";

const currency = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  maximumFractionDigits: 0,
});

type CheckoutGateway = "stripe" | "sslcommerz";

function toCheckoutGateway(method: string): CheckoutGateway | null {
  if (method === "Stripe") return "stripe";
  if (method === "SSLCommerz") return "sslcommerz";
  return null;
}

function pickDefaultGateway(
  gateways: PaymentGatewayRecord[],
  current: CheckoutGateway | null,
): CheckoutGateway | null {
  if (current) {
    const stillAvailable = gateways.some(
      (gateway) => gateway.available && toCheckoutGateway(gateway.method) === current,
    );
    if (stillAvailable) return current;
  }
  for (const gateway of gateways) {
    if (gateway.available) return toCheckoutGateway(gateway.method);
  }
  return null;
}

export function CustomerDashboardView({ section, detailId }: { section: string; detailId?: string }) {
  if (section === "packages") {
    return (
      <Suspense fallback={<div className="flex items-center justify-center py-16"><Spinner /></div>}>
        <PackagesBrowser />
      </Suspense>
    );
  }
  if (section === "bookings") {
    return (
      <Suspense fallback={<div className="flex items-center justify-center py-16"><Spinner /></div>}>
        <CustomerBookingsSection detailId={detailId} />
      </Suspense>
    );
  }
  if (section === "profile") {
    return <CustomerProfileSection />;
  }
  return <CustomerOverviewSection />;
}

function CustomerOverviewSection() {
  const [stats, setStats] = useState<Record<string, unknown> | null>(null);
  const [recentBookings, setRecentBookings] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [analytics, bookings] = await Promise.all([
        caterproApi.getCustomerAnalytics(),
        caterproApi.getBookings(),
      ]);
      setStats(analytics);
      setRecentBookings(Array.isArray(bookings) ? bookings.slice(0, 5) : []);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Could not load overview.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadOverview();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadOverview]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Spinner />
      </div>
    );
  }

  if (error) {
    return (
      <Card className="flex flex-col items-start gap-3 border-red-200 bg-red-50/70 p-6 text-sm text-red-900">
        <div>
          <p className="font-semibold">Unable to load customer overview</p>
          <p className="mt-1 text-xs text-red-700">{error}</p>
        </div>
        <Button size="sm" variant="secondary" onClick={() => void loadOverview()}>
          Retry
        </Button>
      </Card>
    );
  }

  const metricCards = [
    { label: "Total Bookings", value: String(stats?.totalBookings ?? 0) },
    { label: "Pending Requests", value: String(stats?.pendingRequests ?? 0) },
    { label: "Confirmed Bookings", value: String(stats?.confirmedBookings ?? 0) },
    { label: "Completed Events", value: String(stats?.completedEvents ?? 0) },
    { label: "Total Amount Paid", value: currency.format(Number(stats?.totalPaid ?? 0)) },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink-950">Customer overview</h1>
        <p className="mt-1 text-sm text-ink-600">
          Track your catering requests, confirmed events, payments, and AI recommendations.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {metricCards.map((item) => (
          <Card key={item.label} className="p-5">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-500">{item.label}</p>
            <p className="mt-3 text-2xl font-bold text-ink-950">{item.value}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink-950">Recent bookings</h2>
            <Link href="/dashboard/customer/bookings" className="text-xs font-semibold text-brand-700 hover:underline">
              View all
            </Link>
          </div>
          {recentBookings.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title="No bookings yet"
                description="Browse packages and submit your first catering request."
                action={
                  <Link href="/dashboard/customer/packages" className={buttonStyles()}>
                    Explore packages
                  </Link>
                }
              />
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {recentBookings.map((b) => (
                <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ink-100 p-3 text-sm">
                  <div>
                    <p className="font-semibold text-ink-950">{b.packageName}</p>
                    <p className="text-xs text-ink-500">
                      {new Date(b.eventDate).toLocaleDateString()} · {b.guestCount} guests · {currency.format(b.totalAmount)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge>{b.status}</Badge>
                    <Badge>{b.paymentStatus}</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <AiAssistantCard />
      </div>

      <StatusDistributionChart data={stats?.bookingStatusDistribution} />
    </div>
  );
}

function AiAssistantCard() {
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<{ role: "user" | "assistant"; text: string }[]>([]);
  const [loading, setLoading] = useState(false);

  async function handleAsk(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = prompt.trim();
    if (!trimmed) return;
    setMessages((prev) => [...prev, { role: "user", text: trimmed }]);
    setPrompt("");
    setLoading(true);
    try {
      const res = await caterproApi.askAssistant(trimmed);
      setMessages((prev) => [...prev, { role: "assistant", text: res.answer || "No response received." }]);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "AI assistant is currently unavailable.";
      setMessages((prev) => [...prev, { role: "assistant", text: msg }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="flex flex-col p-6">
      <div className="flex items-center gap-2">
        <Bot className="h-5 w-5 text-brand-600" aria-hidden="true" />
        <h2 className="text-base font-semibold text-ink-950">CaterPro AI Assistant</h2>
      </div>
      <p className="mt-1 text-xs text-ink-500">
        Ask for package suggestions based on your event type, guest count, and budget.
      </p>
      <div className="mt-4 flex-1 space-y-3 overflow-y-auto rounded-xl bg-ink-50 p-3 text-xs max-h-64 min-h-40">
        {messages.length === 0 ? (
          <p className="text-ink-500">
            Example: &quot;I am organizing a birthday party for 80 guests with a 40,000 BDT budget.&quot;
          </p>
        ) : (
          messages.map((m, i) => (
            <div
              key={i}
              className={`rounded-lg p-2.5 ${
                m.role === "user" ? "ml-6 bg-brand-600 text-white" : "mr-6 bg-white text-ink-800 border border-ink-100"
              }`}
            >
              {m.text}
            </div>
          ))
        )}
        {loading ? <p className="text-ink-500">Thinking...</p> : null}
      </div>
      <form onSubmit={handleAsk} className="mt-3 flex gap-2">
        <Input
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Ask about packages..."
          disabled={loading}
        />
        <Button type="submit" size="sm" disabled={loading}>
          <Send className="h-4 w-4" aria-hidden="true" />
        </Button>
      </form>
    </Card>
  );
}

function CustomerProfileSection() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [image, setImage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    caterproApi
      .getMe()
      .then((user) => {
        if (!active) return;
        setName(typeof user.name === "string" ? user.name : "");
        setPhone(typeof user.phone === "string" ? user.phone : "");
        setAddress(typeof user.address === "string" ? user.address : "");
        setImage(typeof user.image === "string" ? user.image : "");
      })
      .catch((err) => {
        if (active) toast.error(err instanceof ApiError ? err.message : "Could not load profile.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await caterproApi.updateProfile({
        name,
        phone: phone || null,
        address: address || null,
        image: image || null,
      });
      toast.success("Profile updated.");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not update profile.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Spinner />
      </div>
    );
  }

  return (
    <Card className="max-w-xl p-6">
      <h1 className="text-xl font-semibold text-ink-950">Profile settings</h1>
      <form onSubmit={handleSave} className="mt-5 space-y-4">
        <Field label="Full name" htmlFor="prof-name" required>
          <Input id="prof-name" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Phone" htmlFor="prof-phone">
          <Input id="prof-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </Field>
        <Field label="Address" htmlFor="prof-address">
          <Input id="prof-address" value={address} onChange={(e) => setAddress(e.target.value)} />
        </Field>
        <Field label="Profile image URL" htmlFor="prof-image">
          <Input id="prof-image" value={image} onChange={(e) => setImage(e.target.value)} placeholder="https://..." />
        </Field>
        <Button type="submit" disabled={saving}>
          {saving ? "Saving..." : "Save changes"}
        </Button>
      </form>
    </Card>
  );
}
