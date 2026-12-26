"use client";

import { StatusDistributionChart } from "@/components/dashboard/analytics-charts";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Bot, CreditCard, Send, Star, XCircle } from "lucide-react";
import {
  ApiError,
  caterproApi,
  type BookingRecord,
  type PaymentGatewayRecord,
  type TransactionRecord,
} from "@/lib/caterpro-api";
import { PackagesBrowser } from "@/components/packages-browser";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";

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
    return <PackagesBrowser />;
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

  useEffect(() => {
    let active = true;
    Promise.all([caterproApi.getCustomerAnalytics(), caterproApi.getBookings()])
      .then(([analytics, bookings]) => {
        if (!active) return;
        setStats(analytics);
        setRecentBookings(Array.isArray(bookings) ? bookings.slice(0, 5) : []);
      })
      .catch((err) => {
        if (active) toast.error(err instanceof ApiError ? err.message : "Could not load overview.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Spinner />
      </div>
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

function CustomerBookingsSection({ detailId }: { detailId?: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const paymentVerificationStarted = useRef(false);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [gateways, setGateways] = useState<PaymentGatewayRecord[]>([]);
  const [selected, setSelected] = useState<BookingRecord | null>(null);
  const [reviewBookingId, setReviewBookingId] = useState<string | null>(null);
  const [rating, setRating] = useState("5");
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [bookingDetail, setBookingDetail] = useState<BookingRecord | null>(null);
  const [paymentGateway, setPaymentGateway] = useState<CheckoutGateway | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [bData, tData, gData] = await Promise.all([
        caterproApi.getBookings(),
        caterproApi.getTransactions().catch(() => []),
        caterproApi.getPaymentGateways().catch(() => []),
      ]);
      setBookings(Array.isArray(bData) ? bData : []);
      setTransactions(Array.isArray(tData) ? tData : []);
      const gatewayList = Array.isArray(gData) ? gData : [];
      setGateways(gatewayList);
      setPaymentGateway((current) => pickDefaultGateway(gatewayList, current));
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not load bookings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  useEffect(() => {
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") void loadData();
    };
    const interval = window.setInterval(refreshWhenVisible, 60_000);
    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [loadData]);

  useEffect(() => {
    if (!detailId) {
      return;
    }
    let active = true;
    caterproApi
      .getBookingById(detailId)
      .then((booking) => {
        if (active) setBookingDetail(booking);
      })
      .catch((err) => {
        if (active) toast.error(err instanceof ApiError ? err.message : "Could not load booking details.");
      });
    return () => {
      active = false;
    };
  }, [detailId]);

  useEffect(() => {
    if (paymentVerificationStarted.current) return;
    const payment = searchParams.get("payment");
    if (!payment) return;
    const transactionId = searchParams.get("tran_id");
    const valId = searchParams.get("val_id") || searchParams.get("session_id") || undefined;

    paymentVerificationStarted.current = true;

    const clearPaymentParams = () => {
      const nextParams = new URLSearchParams(searchParams.toString());
      for (const key of [
        "payment",
        "tran_id",
        "val_id",
        "session_id",
        "bookingId",
        "gateway",
        "status",
      ]) {
        nextParams.delete(key);
      }
      const nextUrl = nextParams.toString() ? `${pathname}?${nextParams.toString()}` : pathname;
      router.replace(nextUrl, { scroll: false });
    };

    void (async () => {
      try {
        if (payment === "success") {
          if (!transactionId) {
            toast.error("Payment returned without a transaction reference. If you were charged, contact support.");
            return;
          }
          const loadingToast = toast.loading("Verifying your payment...");
          try {
            const result = await caterproApi.verifyPayment(transactionId, valId);
            toast.success(
              `Payment of ${currency.format(result.transaction.amount)} verified successfully.`,
              { id: loadingToast },
            );
          } catch (err) {
            const message = err instanceof ApiError ? err.message : "Payment verification failed.";
            toast.error(message, { id: loadingToast });
          }
          await loadData();
          return;
        }

        if (payment === "failure") {
          toast.error("Payment failed. No payment was marked as paid. You can try again from your booking.");
          await loadData();
          return;
        }

        if (payment === "cancel") {
          toast("Payment was cancelled. No payment was marked as paid.");
          await loadData();
          return;
        }
      } finally {
        clearPaymentParams();
      }
    })();
  }, [loadData, pathname, router, searchParams]);

  async function handleCancel(id: string) {
    if (!window.confirm("Cancel this pending booking request?")) return;
    setBusyId(id);
    try {
      await caterproApi.cancelBooking(id);
      toast.success("Booking cancelled.");
      await loadData();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not cancel booking.");
    } finally {
      setBusyId(null);
    }
  }

  async function handlePay(id: string) {
    if (!paymentGateway) {
      toast.error("No online payment method is currently available. Please try again later.");
      return;
    }
    setBusyId(id);
    try {
      const res = await caterproApi.initiatePayment(id, paymentGateway);
      if (res.gatewayUrl && /^https?:\/\//i.test(res.gatewayUrl)) {
        window.location.assign(res.gatewayUrl);
        return;
      }
      toast.error("The payment gateway did not return a checkout link. Please try again.");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Payment initiation failed.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!reviewBookingId || !comment.trim()) return;
    setBusyId(reviewBookingId);
    try {
      await caterproApi.createReview({
        bookingId: reviewBookingId,
        rating: Number(rating),
        comment: comment.trim(),
      });
      toast.success("Thank you! Your review has been submitted.");
      setReviewBookingId(null);
      setComment("");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not submit review.");
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Spinner />
      </div>
    );
  }

  if (detailId) {
    if (!bookingDetail) {
      return (
        <div className="flex items-center justify-center py-16">
          <Spinner label="Loading booking details" />
        </div>
      );
    }
    const canCancel = bookingDetail.status === "Pending";
    const canPay =
      bookingDetail.status === "Completed" &&
      bookingDetail.paymentStatus !== "Paid" &&
      bookingDetail.paymentStatus !== "Refunded";
    const availableGateways = gateways.filter(
      (gateway) => gateway.available && toCheckoutGateway(gateway.method) !== null,
    );
    const canStartPayment = canPay && availableGateways.length > 0 && paymentGateway !== null;
    return (
      <div className="space-y-6">
        <div>
          <Link href="/dashboard/customer/bookings" className="text-sm font-medium text-brand-700 hover:underline">
            Back to my bookings
          </Link>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-ink-950">Booking details</h1>
        </div>
        <Card className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold text-ink-950">{bookingDetail.packageName}</h2>
            <div className="flex gap-2">
              <Badge>{bookingDetail.status}</Badge>
              <Badge>{bookingDetail.paymentStatus}</Badge>
            </div>
          </div>
          <dl className="mt-6 grid gap-4 sm:grid-cols-2">
            <div><dt className="text-xs text-ink-500">Event type</dt><dd className="mt-1 text-sm font-medium text-ink-900">{bookingDetail.eventType}</dd></div>
            <div><dt className="text-xs text-ink-500">Event date</dt><dd className="mt-1 text-sm font-medium text-ink-900">{new Date(bookingDetail.eventDate).toLocaleDateString()}</dd></div>
            <div><dt className="text-xs text-ink-500">Event location</dt><dd className="mt-1 text-sm font-medium text-ink-900">{bookingDetail.eventLocation}</dd></div>
            <div><dt className="text-xs text-ink-500">Guest count</dt><dd className="mt-1 text-sm font-medium text-ink-900">{bookingDetail.guestCount}</dd></div>
            <div><dt className="text-xs text-ink-500">Package price</dt><dd className="mt-1 text-sm font-medium text-ink-900">{currency.format(bookingDetail.pricePerPerson)} / person</dd></div>
            <div><dt className="text-xs text-ink-500">Total amount</dt><dd className="mt-1 text-sm font-bold text-brand-700">{currency.format(bookingDetail.totalAmount)}</dd></div>
          </dl>
          {bookingDetail.specialRequirements ? (
            <p className="mt-5 rounded-xl bg-ink-50 p-4 text-sm text-ink-700"><strong>Special requirements:</strong> {bookingDetail.specialRequirements}</p>
          ) : null}
          {bookingDetail.menuItems?.length ? (
            <div className="mt-6">
              <h3 className="text-sm font-semibold text-ink-950">Included menu</h3>
              <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                {bookingDetail.menuItems.map((item, index) => (
                  <li key={`${item.name}-${index}`} className="rounded-xl border border-ink-100 p-3 text-sm text-ink-700">
                    <span className="font-medium text-ink-950">{item.name}</span>
                    {item.category ? ` · ${item.category}` : ""}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <div className="mt-6 flex flex-wrap items-center gap-2">
            {canCancel ? (
              <Button size="sm" variant="ghost" disabled={busyId === bookingDetail.id} onClick={() => handleCancel(bookingDetail.id)}>Cancel booking</Button>
            ) : null}
            {canPay ? (
              availableGateways.length > 0 && paymentGateway !== null ? (
                <div className="flex flex-wrap items-center gap-2">
                  {availableGateways.length > 1 ? (
                    availableGateways.map((gateway) => {
                      const key = toCheckoutGateway(gateway.method);
                      if (!key) return null;
                      return (
                        <Button
                          key={gateway.method}
                          size="sm"
                          variant={paymentGateway === key ? "primary" : "secondary"}
                          disabled={busyId === bookingDetail.id}
                          onClick={() => setPaymentGateway(key)}
                        >
                          {gateway.name}
                        </Button>
                      );
                    })
                  ) : (
                    <span className="text-xs font-medium text-ink-600">
                      Pay via {availableGateways[0].name}
                    </span>
                  )}
                  <Button
                    size="sm"
                    disabled={busyId === bookingDetail.id || !canStartPayment}
                    onClick={() => handlePay(bookingDetail.id)}
                  >
                    <CreditCard className="h-4 w-4" aria-hidden="true" />
                    Pay {currency.format(bookingDetail.totalAmount)}
                  </Button>
                </div>
              ) : (
                <p className="text-xs text-ink-500">
                  Online payment is not available right now because no payment gateway is configured.
                </p>
              )
            ) : null}
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink-950">My bookings</h1>
        <p className="mt-1 text-sm text-ink-600">
          Track event progress, pay after completion, and review completed services.
        </p>
      </div>

      {bookings.length === 0 ? (
        <EmptyState
          title="No booking records yet"
          description="Explore catering packages to submit your first booking request."
          action={
            <Link href="/dashboard/customer/packages" className={buttonStyles()}>
              Browse packages
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => {
            const canCancel = b.status === "Pending";
            const canPay =
              b.status === "Completed" &&
              b.paymentStatus !== "Paid" &&
              b.paymentStatus !== "Refunded";
            const canReview = b.status === "Completed" && b.paymentStatus === "Paid";
            return (
              <Card key={b.id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-ink-950">{b.packageName}</h2>
                      <Badge>{b.status}</Badge>
                      <Badge>{b.paymentStatus}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-ink-500">
                      {b.eventType} · {new Date(b.eventDate).toLocaleDateString()} · {b.eventLocation} · {b.guestCount} guests
                    </p>
                    <p className="mt-2 text-sm font-semibold text-brand-700">
                      Total: {currency.format(b.totalAmount)} ({currency.format(b.pricePerPerson)}/person)
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="secondary" onClick={() => setSelected(selected?.id === b.id ? null : b)}>
                      {selected?.id === b.id ? "Hide details" : "View details"}
                    </Button>
                    {canCancel ? (
                      <Button size="sm" variant="ghost" disabled={busyId === b.id} onClick={() => handleCancel(b.id)}>
                        <XCircle className="mr-1 h-4 w-4" aria-hidden="true" />
                        Cancel
                      </Button>
                    ) : null}
                    {canPay ? (
                      <Button
                        size="sm"
                        disabled={busyId === b.id || !paymentGateway || gateways.every((gateway) => !gateway.available)}
                        onClick={() => handlePay(b.id)}
                        title={
                          paymentGateway
                            ? undefined
                            : "No online payment method is currently available."
                        }
                      >
                        <CreditCard className="mr-1 h-4 w-4" aria-hidden="true" />
                        Pay Full Amount
                      </Button>
                    ) : null}
                    {canReview ? (
                      <Button size="sm" variant="secondary" onClick={() => setReviewBookingId(b.id)}>
                        <Star className="mr-1 h-4 w-4" aria-hidden="true" />
                        Leave Review
                      </Button>
                    ) : null}
                  </div>
                </div>

                {selected?.id === b.id ? (
                  <div className="mt-4 border-t border-ink-100 pt-4 text-xs text-ink-600 space-y-2">
                    {b.specialRequirements ? <p><strong>Special requirements:</strong> {b.specialRequirements}</p> : null}
                    {b.rejectionReason ? <p className="text-red-600"><strong>Rejection reason:</strong> {b.rejectionReason}</p> : null}
                    {b.menuItems?.length ? (
                      <div>
                        <p className="font-semibold text-ink-800">Included menu snapshot:</p>
                        <ul className="mt-1 list-disc pl-5">
                          {b.menuItems.map((m, idx) => (
                            <li key={idx}>{m.name} ({m.category})</li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </Card>
            );
          })}
        </div>
      )}

      {reviewBookingId ? (
        <Card className="p-6">
          <h3 className="text-base font-semibold text-ink-950">Submit review</h3>
          <form onSubmit={handleReviewSubmit} className="mt-4 space-y-4">
            <Field label="Rating (1-5)" htmlFor="rev-rating" required>
              <Input
                id="rev-rating"
                type="number"
                min={1}
                max={5}
                value={rating}
                onChange={(e) => setRating(e.target.value)}
              />
            </Field>
            <Field label="Your review" htmlFor="rev-comment" required>
              <Textarea
                id="rev-comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your experience with this catering service..."
              />
            </Field>
            <div className="flex gap-2">
              <Button type="submit" disabled={busyId === reviewBookingId}>Submit Review</Button>
              <Button type="button" variant="ghost" onClick={() => setReviewBookingId(null)}>Cancel</Button>
            </div>
          </form>
        </Card>
      ) : null}

      <Card className="p-6">
        <h2 className="text-base font-semibold text-ink-950">Payment history</h2>
        {transactions.length === 0 ? (
          <p className="mt-2 text-sm text-ink-500">No payment transactions recorded yet.</p>
        ) : (
          <div className="mt-4 space-y-2">
            {transactions.map((tx) => (
              <div key={tx.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ink-100 p-3 text-xs">
                <div>
                  <p className="font-semibold text-ink-950">{tx.transactionId}</p>
                  <p className="text-ink-500">{new Date(tx.createdAt).toLocaleString()} · {tx.paymentMethod}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-ink-900">{currency.format(tx.amount)}</span>
                  <Badge>{tx.status}</Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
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
