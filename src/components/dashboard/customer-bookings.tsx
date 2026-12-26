"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  MapPin,
  Phone,
  RefreshCw,
  ShieldCheck,
  Star,
  Users,
  Utensils,
  X,
  XCircle,
} from "lucide-react";
import {
  ApiError,
  caterproApi,
  type BookingRecord,
  type PaymentGatewayRecord,
  type PaymentMethod,
  type TransactionRecord,
} from "@/lib/caterpro-api";
import { getPaymentEligibility, pickDefaultGateway } from "@/lib/booking-payments";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const currency = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  maximumFractionDigits: 0,
});

interface PaymentNotice {
  tone: "success" | "error" | "info" | "warning";
  title: string;
  message: string;
}

const bookingBadgeTone: Record<string, string> = {
  Pending: "bg-amber-50 text-amber-800 ring-amber-200",
  Confirmed: "bg-sky-50 text-sky-800 ring-sky-200",
  Preparation: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  "In Progress": "bg-violet-50 text-violet-800 ring-violet-200",
  Completed: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  Cancelled: "bg-rose-50 text-rose-700 ring-rose-200",
  Rejected: "bg-red-50 text-red-700 ring-red-200",
};

const paymentBadgeTone: Record<string, string> = {
  Unpaid: "bg-amber-50 text-amber-800 ring-amber-200",
  "Awaiting Payment": "bg-amber-50 text-amber-800 ring-amber-200",
  Pending: "bg-sky-50 text-sky-800 ring-sky-200",
  Paid: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  Failed: "bg-red-50 text-red-700 ring-red-200",
  Refunded: "bg-slate-100 text-slate-700 ring-slate-200",
};

const noticeTone: Record<PaymentNotice["tone"], string> = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-900",
  error: "border-red-200 bg-red-50 text-red-900",
  info: "border-sky-200 bg-sky-50 text-sky-900",
  warning: "border-amber-200 bg-amber-50 text-amber-900",
};

function formatDate(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-BD", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatDateTime(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-BD", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function StatusBadge({
  kind,
  value,
}: {
  kind: "booking" | "payment";
  value: string;
}) {
  const tones = kind === "booking" ? bookingBadgeTone : paymentBadgeTone;
  return (
    <Badge
      className={cn(
        "ring-1",
        tones[value] ?? "bg-ink-50 text-ink-700 ring-ink-200"
      )}
    >
      {value}
    </Badge>
  );
}

function NoticeBanner({
  notice,
  onDismiss,
}: {
  notice: PaymentNotice;
  onDismiss: () => void;
}) {
  return (
    <div
      role={notice.tone === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-3 rounded-2xl border p-4 text-sm",
        noticeTone[notice.tone]
      )}
    >
      {notice.tone === "success" ? (
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      ) : notice.tone === "error" ? (
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      ) : (
        <Clock className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      )}
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{notice.title}</p>
        <p className="mt-0.5 text-xs leading-5 opacity-90">{notice.message}</p>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="rounded-full p-1 transition hover:bg-black/5"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}

function PaymentGatewayChooser({
  gateways,
  gatewayError,
  selectedGateway,
  onSelectGateway,
  disabled,
  onRetry,
}: {
  gateways: PaymentGatewayRecord[];
  gatewayError: string | null;
  selectedGateway: PaymentMethod;
  onSelectGateway: (method: PaymentMethod) => void;
  disabled?: boolean;
  onRetry: () => void;
}) {
  const available = gateways.filter((gateway) => gateway.available);

  if (gatewayError) {
    return (
      <div
        role="alert"
        className="flex flex-col items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
      >
        <div>
          <p className="font-semibold">Payment methods could not be loaded</p>
          <p className="mt-1 text-xs text-red-700">{gatewayError}</p>
        </div>
        <Button type="button" size="sm" variant="secondary" onClick={onRetry}>
          Try again
        </Button>
      </div>
    );
  }

  if (available.length === 0) {
    return (
      <div
        role="status"
        className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
      >
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p>
          Online payment is not available right now because no payment gateway is
          configured. Please try again later or contact support.
        </p>
      </div>
    );
  }

  return (
    <fieldset disabled={disabled} className="space-y-2">
      <legend className="text-sm font-semibold text-ink-900">
        Choose a payment gateway
      </legend>
      <div
        className={cn(
          "grid gap-3",
          available.length > 1 ? "sm:grid-cols-2" : "sm:max-w-md"
        )}
      >
        {available.map((gateway) => {
          const checked = selectedGateway === gateway.method;
          return (
            <label
              key={gateway.method}
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition",
                checked
                  ? "border-brand-500 bg-brand-50/70 ring-1 ring-brand-200"
                  : "border-ink-200 bg-white hover:border-brand-300 hover:bg-brand-50/30",
                disabled && "cursor-not-allowed opacity-70"
              )}
            >
              <input
                type="radio"
                name="payment-gateway"
                value={gateway.method}
                checked={checked}
                onChange={() => onSelectGateway(gateway.method)}
                disabled={disabled}
                className="mt-1 h-4 w-4 accent-brand-600"
              />
              <span className="min-w-0">
                <span className="flex items-center gap-2 text-sm font-semibold text-ink-950">
                  <CreditCard className="h-4 w-4 text-brand-600" aria-hidden="true" />
                  {gateway.name}
                </span>
                <span className="mt-1 block text-xs leading-5 text-ink-600">
                  {gateway.description}
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function PaymentDialog({
  booking,
  gateways,
  gatewayError,
  selectedGateway,
  onSelectGateway,
  onClose,
  onConfirm,
  onRetryGateways,
  busy,
  error,
}: {
  booking: BookingRecord;
  gateways: PaymentGatewayRecord[];
  gatewayError: string | null;
  selectedGateway: PaymentMethod;
  onSelectGateway: (method: PaymentMethod) => void;
  onClose: () => void;
  onConfirm: (booking: BookingRecord, gateway: PaymentMethod) => void;
  onRetryGateways: () => void;
  busy: boolean;
  error: string | null;
}) {
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [busy, onClose]);

  const available = gateways.filter((gateway) => gateway.available);
  const canConfirm = !busy && available.length > 0 && !gatewayError;
  const eligibility = getPaymentEligibility(booking);

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-dialog-title"
        className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl sm:max-w-lg sm:rounded-2xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="payment-dialog-title"
              className="text-lg font-semibold text-ink-950"
            >
              {eligibility.action === "retry" ? "Retry payment" : "Complete your payment"}
            </h2>
            <p className="mt-1 text-xs text-ink-500">
              Secure payment for your confirmed catering booking.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close payment dialog"
            className="rounded-full p-1.5 text-ink-500 transition hover:bg-ink-100 hover:text-ink-900 disabled:opacity-50"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 rounded-xl border border-ink-100 bg-ink-50/70 p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink-950">
                {booking.packageName}
              </p>
              <p className="mt-0.5 text-xs text-ink-500">
                Booking ID: {booking.bookingCode || booking.id}
              </p>
            </div>
            <p className="shrink-0 text-lg font-bold text-brand-700">
              {currency.format(booking.totalAmount)}
            </p>
          </div>
        </div>

        <div className="mt-5">
          <PaymentGatewayChooser
            gateways={gateways}
            gatewayError={gatewayError}
            selectedGateway={selectedGateway}
            onSelectGateway={onSelectGateway}
            disabled={busy}
            onRetry={onRetryGateways}
          />
        </div>

        {error ? (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-900"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>{error}</p>
          </div>
        ) : null}

        <div className="mt-4 flex items-start gap-2 rounded-xl bg-sage-50 p-3 text-xs leading-5 text-sage-900">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            You will be redirected to the selected gateway&apos;s secure checkout.
            Your booking is marked Paid only after server-side verification.
          </p>
        </div>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button
            onClick={() => onConfirm(booking, selectedGateway)}
            disabled={!canConfirm}
            className="min-w-44"
          >
            {busy ? (
              <>
                <Spinner className="text-white" label="Redirecting to checkout" />
                Redirecting...
              </>
            ) : (
              <>
                <CreditCard className="h-4 w-4" aria-hidden="true" />
                {eligibility.action === "retry"
                  ? "Retry Payment"
                  : eligibility.canPayNow
                    ? "Pay Now"
                    : "Complete Payment"}{" "}
                · {currency.format(booking.totalAmount)}
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

function PaymentHistory({
  transactions,
  loading,
  error,
  onRetry,
}: {
  transactions: TransactionRecord[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}) {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Spinner label="Loading payment history" />
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="mt-4 flex flex-col items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
      >
        <div>
          <p className="font-semibold">Unable to load payment history</p>
          <p className="mt-1 text-xs text-red-700">{error}</p>
        </div>
        {onRetry ? (
          <Button size="sm" variant="secondary" onClick={onRetry}>
            Retry
          </Button>
        ) : null}
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <p className="mt-4 rounded-xl border border-dashed border-ink-200 p-6 text-center text-sm text-ink-500">
        No payment transactions recorded yet.
      </p>
    );
  }

  return (
    <>
      <div className="mt-4 hidden overflow-x-auto rounded-xl border border-ink-100 md:block">
        <table className="min-w-full divide-y divide-ink-100 text-left text-sm">
          <thead className="bg-ink-50 text-[11px] uppercase tracking-wide text-ink-500">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">
                Booking ID
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Transaction ID
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Payment gateway
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Amount
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Payment date
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Payment status
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100 bg-white">
            {transactions.map((transaction) => (
              <tr key={transaction.id} className="hover:bg-ink-50/60">
                <td className="px-4 py-3 align-top">
                  <p className="font-medium text-ink-900">
                    {transaction.bookingCode || transaction.bookingId}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-ink-400">
                    {transaction.bookingId}
                  </p>
                </td>
                <td className="px-4 py-3 align-top font-mono text-xs text-ink-700">
                  {transaction.transactionId}
                </td>
                <td className="px-4 py-3 align-top">
                  <Badge className="bg-white text-ink-800 ring-1 ring-ink-200">
                    {transaction.paymentMethod}
                  </Badge>
                </td>
                <td className="px-4 py-3 align-top font-semibold text-ink-900">
                  {currency.format(transaction.amount)}
                </td>
                <td className="px-4 py-3 align-top text-ink-600">
                  {formatDateTime(transaction.paidAt ?? transaction.createdAt)}
                </td>
                <td className="px-4 py-3 align-top">
                  <StatusBadge kind="payment" value={transaction.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 space-y-3 md:hidden">
        {transactions.map((transaction) => (
          <div
            key={transaction.id}
            className="rounded-xl border border-ink-100 bg-white p-4 text-sm shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs text-ink-500">Booking ID</p>
                <p className="mt-0.5 break-words font-medium text-ink-900">
                  {transaction.bookingCode || transaction.bookingId}
                </p>
              </div>
              <StatusBadge kind="payment" value={transaction.status} />
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-3 text-xs">
              <div className="col-span-2">
                <dt className="text-ink-500">Transaction ID</dt>
                <dd className="mt-0.5 break-all font-mono text-ink-800">
                  {transaction.transactionId}
                </dd>
              </div>
              <div>
                <dt className="text-ink-500">Payment gateway</dt>
                <dd className="mt-0.5 font-medium text-ink-900">
                  {transaction.paymentMethod}
                </dd>
              </div>
              <div>
                <dt className="text-ink-500">Amount</dt>
                <dd className="mt-0.5 font-semibold text-ink-900">
                  {currency.format(transaction.amount)}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-ink-500">Payment date</dt>
                <dd className="mt-0.5 font-medium text-ink-900">
                  {formatDateTime(transaction.paidAt ?? transaction.createdAt)}
                </dd>
              </div>
            </dl>
          </div>
        ))}
      </div>
    </>
  );
}

function BookingDetailView({
  booking,
  transactions,
  gateways,
  gatewayError,
  selectedGateway,
  onSelectGateway,
  onRetryGateways,
  busy,
  onPay,
  onResume,
  onCancel,
  historyLoading,
  historyError,
  onRetryHistory,
  notice,
  onDismissNotice,
}: {
  booking: BookingRecord;
  transactions: TransactionRecord[];
  gateways: PaymentGatewayRecord[];
  gatewayError: string | null;
  selectedGateway: PaymentMethod;
  onSelectGateway: (method: PaymentMethod) => void;
  onRetryGateways: () => void;
  busy: boolean;
  onPay: (gateway: PaymentMethod) => void;
  onResume: () => void;
  onCancel: () => void;
  historyLoading: boolean;
  historyError: string | null;
  onRetryHistory: () => void;
  notice: PaymentNotice | null;
  onDismissNotice: () => void;
}) {
  const eligibility = getPaymentEligibility(booking);
  const partner = booking.managerSnapshot;
  const menuItems = booking.menuSnapshot ?? [];
  const canCancel = booking.status === "Pending";
  const hasAvailableGateway = gateways.some((gateway) => gateway.available);
  const canChooseGateway =
    eligibility.action === "pay" || eligibility.action === "retry";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href="/dashboard/customer/bookings"
            className="text-sm font-medium text-brand-700 hover:underline"
          >
            ← Back to My bookings
          </Link>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink-950">
            Booking details
          </h1>
          <p className="mt-1 text-sm text-ink-600">
            Booking ID:{" "}
            <span className="font-mono text-xs font-semibold text-ink-800">
              {booking.bookingCode || booking.id}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge kind="booking" value={booking.status} />
          <StatusBadge kind="payment" value={booking.paymentStatus} />
        </div>
      </div>

      {notice ? (
        <NoticeBanner notice={notice} onDismiss={onDismissNotice} />
      ) : null}

      <Card className="overflow-hidden">
        <div className="grid md:grid-cols-[minmax(0,320px)_1fr]">
          <div className="relative aspect-[4/3] bg-ink-100 md:aspect-auto md:min-h-[280px]">
            <Image
              src={booking.packageImage || "/images/buffet-food.jpg"}
              alt={booking.packageName}
              fill
              sizes="(max-width: 768px) 100vw, 320px"
              className="object-cover"
              unoptimized={Boolean(booking.packageImage?.startsWith("http"))}
            />
          </div>
          <div className="p-5 sm:p-6">
            <h2 className="text-xl font-semibold text-ink-950">
              {booking.packageName}
            </h2>
            {booking.packageDescription ? (
              <p className="mt-2 text-sm leading-6 text-ink-600">
                {booking.packageDescription}
              </p>
            ) : null}

            <dl className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-ink-500">
                  Event type
                </dt>
                <dd className="mt-1 text-sm font-medium text-ink-900">
                  {booking.eventType}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-ink-500">
                  Event date
                </dt>
                <dd className="mt-1 flex items-center gap-1.5 text-sm font-medium text-ink-900">
                  <Calendar className="h-4 w-4 text-ink-400" aria-hidden="true" />
                  {formatDate(booking.eventDate)}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-medium uppercase tracking-wide text-ink-500">
                  Event location
                </dt>
                <dd className="mt-1 flex items-start gap-1.5 text-sm font-medium text-ink-900">
                  <MapPin
                    className="mt-0.5 h-4 w-4 shrink-0 text-ink-400"
                    aria-hidden="true"
                  />
                  {booking.eventLocation}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-ink-500">
                  Guest count
                </dt>
                <dd className="mt-1 flex items-center gap-1.5 text-sm font-medium text-ink-900">
                  <Users className="h-4 w-4 text-ink-400" aria-hidden="true" />
                  {booking.guestCount} guests
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-ink-500">
                  Price per person
                </dt>
                <dd className="mt-1 text-sm font-medium text-ink-900">
                  {currency.format(booking.packagePricePerPerson)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-ink-500">
                  Total amount
                </dt>
                <dd className="mt-1 text-lg font-bold text-brand-700">
                  {currency.format(booking.totalAmount)}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="border-b border-ink-100 bg-gradient-to-r from-brand-50 via-white to-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-ink-950">Payment</h2>
              <p className="mt-1 text-sm text-ink-600">
                Pay securely online for your completed event.
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs font-medium uppercase tracking-wide text-ink-500">
                Amount due
              </p>
              <p className="text-2xl font-bold text-brand-700">
                {currency.format(booking.totalAmount)}
              </p>
            </div>
          </div>
        </div>
        <div className="space-y-5 p-5 sm:p-6">
          {canChooseGateway ? (
            <>
              <div
                className={cn(
                  "flex items-start gap-2 rounded-xl border p-3 text-sm",
                  eligibility.action === "retry"
                    ? "border-amber-200 bg-amber-50 text-amber-900"
                    : "border-sage-200 bg-sage-50 text-sage-900"
                )}
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <p>{eligibility.hint}</p>
              </div>

              <PaymentGatewayChooser
                gateways={gateways}
                gatewayError={gatewayError}
                selectedGateway={selectedGateway}
                onSelectGateway={onSelectGateway}
                disabled={busy}
                onRetry={onRetryGateways}
              />

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <Button
                  size="lg"
                  disabled={busy || !hasAvailableGateway || Boolean(gatewayError)}
                  onClick={() => onPay(selectedGateway)}
                  className="min-w-56 shadow-md"
                >
                  {busy ? (
                    <>
                      <Spinner
                        className="text-white"
                        label="Redirecting to checkout"
                      />
                      Redirecting...
                    </>
                  ) : (
                    <>
                      <CreditCard className="h-4 w-4" aria-hidden="true" />
                      {eligibility.action === "pay"
                        ? `${
                            eligibility.canPayNow
                              ? "Pay Now"
                              : "Complete Payment"
                          } · ${currency.format(booking.totalAmount)}`
                        : `Retry Payment · ${currency.format(booking.totalAmount)}`}
                    </>
                  )}
                </Button>
                {canCancel ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    onClick={onCancel}
                  >
                    Cancel booking
                  </Button>
                ) : null}
              </div>
              <p className="flex items-start gap-2 text-xs leading-5 text-ink-500">
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-sage-600"
                  aria-hidden="true"
                />
                You will be redirected to the selected gateway&apos;s secure
                checkout page. Payment status is updated only after the gateway
                response is verified on our server.
              </p>
            </>
          ) : eligibility.action === "resume" ? (
            <>
              <div className="flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50 p-3 text-sm text-sky-900">
                <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p>{eligibility.hint}</p>
              </div>
              <Button
                size="lg"
                disabled={busy}
                onClick={onResume}
                className="min-w-56 shadow-md"
              >
                {busy ? (
                  <>
                    <Spinner className="text-white" label="Resuming payment" />
                    Resuming...
                  </>
                ) : (
                  <>
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    Resume payment
                  </>
                )}
              </Button>
              {canCancel ? (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={busy}
                  onClick={onCancel}
                >
                  Cancel booking
                </Button>
              ) : null}
            </>
          ) : (
            <div
              className={cn(
                "flex items-start gap-2 rounded-xl border p-4 text-sm",
                booking.paymentStatus === "Paid"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : booking.paymentStatus === "Failed"
                    ? "border-amber-200 bg-amber-50 text-amber-900"
                    : "border-ink-200 bg-ink-50 text-ink-700"
              )}
            >
              {booking.paymentStatus === "Paid" ? (
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <p>{eligibility.hint}</p>
              {canCancel ? (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={busy}
                  onClick={onCancel}
                >
                  Cancel booking
                </Button>
              ) : null}
            </div>
          )}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5 sm:p-6">
          <h2 className="text-base font-semibold text-ink-950">
            Catering partner
          </h2>
          {partner ? (
            <div className="mt-4 space-y-2 text-sm text-ink-700">
              <p className="font-semibold text-ink-950">
                {partner.businessName || partner.name}
              </p>
              {partner.name && partner.businessName && partner.name !== partner.businessName ? (
                <p className="text-xs text-ink-500">Contact: {partner.name}</p>
              ) : null}
              {partner.businessPhone ? (
                <p className="flex items-center gap-2 text-xs text-ink-600">
                  <Phone className="h-3.5 w-3.5 text-ink-400" aria-hidden="true" />
                  {partner.businessPhone}
                </p>
              ) : null}
              {partner.businessAddress ? (
                <p className="flex items-start gap-2 text-xs text-ink-600">
                  <MapPin
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-400"
                    aria-hidden="true"
                  />
                  {partner.businessAddress}
                </p>
              ) : null}
            </div>
          ) : (
            <p className="mt-3 text-sm text-ink-500">
              Catering partner information is not available for this booking.
            </p>
          )}
        </Card>

        <Card className="p-5 sm:p-6">
          <h2 className="text-base font-semibold text-ink-950">
            Special requirements
          </h2>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-ink-700">
            {booking.specialRequirements?.trim()
              ? booking.specialRequirements
              : "No special requirements were provided for this booking."}
          </p>
          {booking.cancellationReason ? (
            <p className="mt-4 rounded-lg bg-rose-50 p-3 text-xs text-rose-800">
              <strong>Cancellation reason:</strong> {booking.cancellationReason}
            </p>
          ) : null}
          {booking.rejectionReason ? (
            <p className="mt-4 rounded-lg bg-red-50 p-3 text-xs text-red-800">
              <strong>Rejection reason:</strong> {booking.rejectionReason}
            </p>
          ) : null}
        </Card>
      </div>

      <Card className="p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <Utensils className="h-5 w-5 text-brand-600" aria-hidden="true" />
          <h2 className="text-base font-semibold text-ink-950">
            Included menu items
          </h2>
        </div>
        {menuItems.length > 0 ? (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {menuItems.map((item, index) => (
              <li
                key={`${item.id ?? item.name}-${index}`}
                className="rounded-xl border border-ink-100 bg-ink-50/40 p-4 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-ink-950">{item.name}</span>
                  {item.category ? (
                    <Badge className="bg-white text-ink-700 ring-1 ring-ink-200">
                      {item.category}
                    </Badge>
                  ) : null}
                </div>
                {item.description ? (
                  <p className="mt-1 text-xs leading-5 text-ink-600">
                    {item.description}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-ink-500">
            Menu details are not available for this booking.
          </p>
        )}
      </Card>

      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-ink-950">
            Payment history for this booking
          </h2>
          <Link
            href="/dashboard/customer/bookings"
            className="text-xs font-semibold text-brand-700 hover:underline"
          >
            View all bookings
          </Link>
        </div>
        <PaymentHistory
          transactions={transactions}
          loading={historyLoading}
          error={historyError}
          onRetry={onRetryHistory}
        />
      </Card>
    </div>
  );
}

export function CustomerBookingsSection({ detailId }: { detailId?: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const paymentVerificationStarted = useRef(false);

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [gateways, setGateways] = useState<PaymentGatewayRecord[]>([]);
  const [selectedGateway, setSelectedGateway] =
    useState<PaymentMethod>("SSLCommerz");
  const [gatewayError, setGatewayError] = useState<string | null>(null);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [selected, setSelected] = useState<BookingRecord | null>(null);
  const [reviewBookingId, setReviewBookingId] = useState<string | null>(null);
  const [rating, setRating] = useState("5");
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [payingBooking, setPayingBooking] = useState<BookingRecord | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [paymentNotice, setPaymentNotice] = useState<PaymentNotice | null>(
    null
  );

  const [detailBooking, setDetailBooking] = useState<BookingRecord | null>(null);
  const [detailLoading, setDetailLoading] = useState(Boolean(detailId));
  const [detailError, setDetailError] = useState<string | null>(null);

  const refreshGateways = useCallback(async () => {
    try {
      const items = await caterproApi.getPaymentGateways();
      setGateways(items);
      setGatewayError(null);
      setSelectedGateway((current) => pickDefaultGateway(items, current));
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : "Payment methods could not be loaded.";
      setGatewayError(msg);
    }
  }, []);

  const loadData = useCallback(async () => {
    setError(null);
    setHistoryError(null);
    try {
      const [bookingsResult, transactionsResult, gatewaysResult] =
        await Promise.allSettled([
          caterproApi.getBookings(),
          caterproApi.getAllTransactions(),
          caterproApi.getPaymentGateways(),
        ]);

      if (bookingsResult.status === "fulfilled") {
        setBookings(Array.isArray(bookingsResult.value) ? bookingsResult.value : []);
      } else {
        const msg =
          bookingsResult.reason instanceof ApiError
            ? bookingsResult.reason.message
            : "Could not load bookings.";
        setError(msg);
        toast.error(msg);
      }

      if (transactionsResult.status === "fulfilled") {
        setTransactions(transactionsResult.value);
      } else {
        setTransactions([]);
        setHistoryError("Payment history could not be loaded.");
      }

      if (gatewaysResult.status === "fulfilled") {
        const items = gatewaysResult.value;
        setGateways(items);
        setGatewayError(null);
        setSelectedGateway((current) => pickDefaultGateway(items, current));
      } else {
        setGateways([]);
        setGatewayError("Payment methods could not be loaded.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const loadDetail = useCallback(async () => {
    if (!detailId) {
      setDetailBooking(null);
      setDetailError(null);
      setDetailLoading(false);
      return;
    }
    setDetailLoading(true);
    setDetailError(null);
    try {
      const booking = await caterproApi.getBookingById(detailId);
      setDetailBooking(booking);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : "Could not load booking details.";
      setDetailError(msg);
      toast.error(msg);
    } finally {
      setDetailLoading(false);
    }
  }, [detailId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData();
      void loadDetail();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadData, loadDetail]);

  useEffect(() => {
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") {
        void loadData();
        if (detailId) void loadDetail();
      }
    };
    const interval = window.setInterval(refreshWhenVisible, 60_000);
    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [detailId, loadData, loadDetail]);

  useEffect(() => {
    const handlePaymentReturn = () => {
      if (paymentVerificationStarted.current) return;
      const payment = searchParams.get("payment");
      if (!payment) return;

    const transactionId = searchParams.get("tran_id");
    const valId =
      searchParams.get("val_id") ??
      searchParams.get("session_id") ??
      undefined;

    const cleanUrl = () => {
      const nextParams = new URLSearchParams(searchParams.toString());
      for (const key of [
        "payment",
        "tran_id",
        "val_id",
        "session_id",
        "bookingId",
        "gateway",
      ]) {
        nextParams.delete(key);
      }
      const nextUrl = nextParams.toString()
        ? `${pathname}?${nextParams.toString()}`
        : pathname;
      router.replace(nextUrl, { scroll: false });
    };

    if (payment === "failure") {
      paymentVerificationStarted.current = true;
      setPaymentNotice({
        tone: "error",
        title: "Payment failed",
        message:
          "Your payment could not be completed. No payment has been marked as paid. You can try again when you are ready.",
      });
      toast.error(
        "Payment failed or could not be completed. Please try again."
      );
      cleanUrl();
      void loadData();
      if (detailId) void loadDetail();
      return;
    }

    if (payment === "cancel") {
      paymentVerificationStarted.current = true;
      setPaymentNotice({
        tone: "warning",
        title: "Payment cancelled",
        message:
          "Checkout was cancelled. Your booking has not been marked as paid. You can resume the pending payment or try again.",
      });
      toast.message("Payment was cancelled. No amount was charged.");
      cleanUrl();
      void loadData();
      if (detailId) void loadDetail();
      return;
    }

    if (payment === "pending") {
      paymentVerificationStarted.current = true;
      setPaymentNotice({
        tone: "info",
        title: "Payment pending",
        message:
          "Your payment is still pending. Use Resume payment on your booking to continue checkout, or try again after a failed attempt.",
      });
      toast.message("Payment is still pending.");
      cleanUrl();
      void loadData();
      if (detailId) void loadDetail();
      return;
    }

    if (payment !== "success") return;

    if (!transactionId) {
      paymentVerificationStarted.current = true;
      setPaymentNotice({
        tone: "error",
        title: "Payment verification failed",
        message:
          "The payment reference is missing from the return URL. If you were charged, please contact support with your transaction details.",
      });
      toast.error("Missing payment reference.");
      cleanUrl();
      return;
    }

    paymentVerificationStarted.current = true;
    void (async () => {
      const loadingToast = toast.loading("Verifying your payment...");
      try {
        const result = await caterproApi.verifyPayment(transactionId, valId);
        setPaymentNotice({
          tone: "success",
          title: "Payment verified",
          message: `Payment of ${currency.format(result.transaction.amount)} via ${result.transaction.paymentMethod} was verified successfully. Your booking is now marked Paid.`,
        });
        toast.success("Payment verified successfully.", {
          id: loadingToast,
        });
        await Promise.all([
          loadData(),
          detailId ? loadDetail() : Promise.resolve(),
        ]);
      } catch (err) {
        const message =
          err instanceof ApiError
            ? err.message
            : "Payment verification failed.";
        setPaymentNotice({
          tone: "error",
          title: "Payment verification failed",
          message:
            "We could not verify your payment with the gateway. Your booking has not been marked as Paid. Please try again or contact support if you were charged.",
        });
        toast.error(message, { id: loadingToast });
        await Promise.all([
          loadData(),
          detailId ? loadDetail() : Promise.resolve(),
        ]);
      } finally {
        cleanUrl();
      }
      })();
    };
    const timer = window.setTimeout(handlePaymentReturn, 0);
    return () => window.clearTimeout(timer);
  }, [detailId, loadData, loadDetail, pathname, router, searchParams]);

  async function handleCancel(id: string) {
    if (!window.confirm("Cancel this pending booking request?")) return;
    setBusyId(id);
    try {
      await caterproApi.cancelBooking(id);
      toast.success("Booking cancelled.");
      await Promise.all([
        loadData(),
        detailId ? loadDetail() : Promise.resolve(),
      ]);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Could not cancel booking."
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleInitiatePayment(
    booking: BookingRecord,
    gateway?: PaymentMethod
  ) {
    if (busyId) return;
    setBusyId(booking.id);
    setPaymentError(null);
    try {
      const res = await caterproApi.initiatePayment(booking.id, gateway);
      if (res.gatewayUrl) {
        setPaymentNotice({
          tone: "info",
          title: `Redirecting to ${res.transaction.paymentMethod} checkout`,
          message:
            "Complete your payment on the secure gateway page. You will be returned here for verification.",
        });
        window.location.assign(res.gatewayUrl);
        return;
      }
      const message =
        "The payment gateway did not return a checkout link. Please try again.";
      setPaymentError(message);
      setPaymentNotice({
        tone: "error",
        title: "Payment could not be started",
        message,
      });
      toast.error(message);
      setBusyId(null);
      await Promise.all([
        loadData(),
        detailId ? loadDetail() : Promise.resolve(),
      ]);
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : "Payment initiation failed. Please try again.";
      setPaymentError(message);
      setPaymentNotice({
        tone: "error",
        title: "Payment could not be started",
        message,
      });
      toast.error(message);
      setBusyId(null);
      await Promise.all([
        loadData(),
        detailId ? loadDetail() : Promise.resolve(),
      ]);
    }
  }

  function openPaymentDialog(booking: BookingRecord) {
    setPaymentError(null);
    setPayingBooking(booking);
  }

  function closePaymentDialog() {
    if (busyId) return;
    setPayingBooking(null);
    setPaymentError(null);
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
      setRating("5");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Could not submit review."
      );
    } finally {
      setBusyId(null);
    }
  }

  const detailTransactions = useMemo(() => {
    if (!detailBooking) return [];
    return transactions.filter(
      (transaction) =>
        transaction.bookingId === detailBooking.id ||
        (detailBooking.bookingCode &&
          transaction.bookingCode === detailBooking.bookingCode)
    );
  }, [detailBooking, transactions]);

  const reviewBooking = reviewBookingId
    ? bookings.find((booking) => booking.id === reviewBookingId) ?? null
    : null;

  if (detailId) {
    if (detailLoading && !detailBooking) {
      return (
        <div className="flex items-center justify-center py-16">
          <Spinner label="Loading booking details" />
        </div>
      );
    }
    if (detailError && !detailBooking) {
      return (
        <Card
          role="alert"
          className="flex flex-col items-start gap-4 border-red-200 bg-red-50/70 p-6 text-sm text-red-900"
        >
          <div>
            <p className="font-semibold">Unable to load booking details</p>
            <p className="mt-1 text-xs text-red-700">{detailError}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => void loadDetail()}>
              Retry
            </Button>
            <Link
              href="/dashboard/customer/bookings"
              className={buttonStyles({ variant: "ghost", size: "sm" })}
            >
              Back to My bookings
            </Link>
          </div>
        </Card>
      );
    }
    if (!detailBooking) {
      return (
        <div className="flex items-center justify-center py-16">
          <Spinner label="Loading booking details" />
        </div>
      );
    }

    return (
      <BookingDetailView
        booking={detailBooking}
        transactions={detailTransactions}
        gateways={gateways}
        gatewayError={gatewayError}
        selectedGateway={selectedGateway}
        onSelectGateway={setSelectedGateway}
        onRetryGateways={() => void refreshGateways()}
        busy={busyId === detailBooking.id}
        onPay={(gateway) => void handleInitiatePayment(detailBooking, gateway)}
        onResume={() => void handleInitiatePayment(detailBooking)}
        onCancel={() => void handleCancel(detailBooking.id)}
        historyLoading={loading}
        historyError={historyError}
        onRetryHistory={() => void loadData()}
        notice={paymentNotice}
        onDismissNotice={() => setPaymentNotice(null)}
      />
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Spinner label="Loading your bookings" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink-950">
          My bookings
        </h1>
        <p className="mt-1 text-sm text-ink-600">
          Track event progress, pay securely after confirmation, and review your
          payment history.
        </p>
      </div>

      {paymentNotice ? (
        <NoticeBanner
          notice={paymentNotice}
          onDismiss={() => setPaymentNotice(null)}
        />
      ) : null}

      {error ? (
        <Card className="flex flex-col items-start gap-3 border-red-200 bg-red-50/70 p-6 text-sm text-red-900">
          <div>
            <p className="font-semibold">Unable to load bookings</p>
            <p className="mt-1 text-xs text-red-700">{error}</p>
          </div>
          <Button size="sm" variant="secondary" onClick={() => void loadData()}>
            Retry
          </Button>
        </Card>
      ) : bookings.length === 0 ? (
        <EmptyState
          title="No booking records yet"
          description="Explore catering packages to submit your first booking request."
          action={
            <Link
              href="/dashboard/customer/packages"
              className={buttonStyles()}
            >
              Browse packages
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const eligibility = getPaymentEligibility(booking);
            const canCancel = booking.status === "Pending";
            const canReview =
              booking.status === "Completed" && booking.paymentStatus === "Paid";
            const busy = busyId === booking.id;
            const showPaymentButton =
              eligibility.action === "pay" || eligibility.action === "retry";
            return (
              <Card key={booking.id} className="overflow-hidden">
                <div className="flex flex-col gap-5 p-5 sm:flex-row">
                  <div className="relative h-44 w-full shrink-0 overflow-hidden rounded-xl bg-ink-100 sm:h-32 sm:w-44">
                    <Image
                      src={booking.packageImage || "/images/buffet-food.jpg"}
                      alt={booking.packageName}
                      fill
                      sizes="(max-width: 640px) 100vw, 176px"
                      className="object-cover"
                      unoptimized={Boolean(
                        booking.packageImage?.startsWith("http")
                      )}
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-ink-950">
                        {booking.packageName}
                      </h2>
                      <StatusBadge kind="booking" value={booking.status} />
                      <StatusBadge kind="payment" value={booking.paymentStatus} />
                    </div>
                    <p className="mt-1 text-xs text-ink-500">
                      Booking ID:{" "}
                      <span className="font-mono font-medium text-ink-700">
                        {booking.bookingCode || booking.id}
                      </span>
                    </p>
                    <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-600">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-ink-400" aria-hidden="true" />
                        {formatDate(booking.eventDate)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-ink-400" aria-hidden="true" />
                        {booking.eventLocation}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-ink-400" aria-hidden="true" />
                        {booking.guestCount} guests
                      </span>
                    </p>
                    <p className="mt-2 text-sm font-semibold text-brand-700">
                      Total: {currency.format(booking.totalAmount)}{" "}
                      <span className="text-xs font-normal text-ink-500">
                        ({currency.format(booking.packagePricePerPerson)} / person)
                      </span>
                    </p>
                    {booking.status === "Completed" &&
                    eligibility.action &&
                    eligibility.action !== "pay" ? (
                      <p className="mt-2 inline-flex items-start gap-1.5 rounded-lg bg-ink-50 px-2.5 py-1.5 text-xs text-ink-600">
                        <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        {eligibility.hint}
                      </p>
                    ) : null}

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <Link
                        href={`/dashboard/customer/bookings/${booking.id}`}
                        className={buttonStyles({ variant: "secondary", size: "sm" })}
                      >
                        View Details
                      </Link>
                      {showPaymentButton ? (
                        <Button
                          size="sm"
                          disabled={busy}
                          onClick={() => openPaymentDialog(booking)}
                          className="shadow-sm"
                        >
                          <CreditCard className="h-4 w-4" aria-hidden="true" />
                          {eligibility.action === "retry"
                            ? "Retry Payment"
                            : eligibility.canPayNow
                              ? "Pay Now"
                              : "Complete Payment"}
                        </Button>
                      ) : null}
                      {eligibility.action === "resume" ? (
                        <Button
                          size="sm"
                          disabled={busy}
                          onClick={() => void handleInitiatePayment(booking)}
                          className="shadow-sm"
                        >
                          {busy ? (
                            <Spinner className="text-white" label="Resuming payment" />
                          ) : (
                            <RefreshCw className="h-4 w-4" aria-hidden="true" />
                          )}
                          {busy ? "Resuming..." : "Resume payment"}
                        </Button>
                      ) : null}
                      {canCancel ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={busy}
                          onClick={() => void handleCancel(booking.id)}
                        >
                          <XCircle className="h-4 w-4" aria-hidden="true" />
                          Cancel
                        </Button>
                      ) : null}
                      {canReview ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => setReviewBookingId(booking.id)}
                        >
                          <Star className="h-4 w-4" aria-hidden="true" />
                          Leave Review
                        </Button>
                      ) : null}
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setSelected(selected?.id === booking.id ? null : booking)
                        }
                      >
                        {selected?.id === booking.id ? "Hide quick view" : "Quick view"}
                      </Button>
                    </div>
                  </div>
                </div>

                {selected?.id === booking.id ? (
                  <div className="space-y-2 border-t border-ink-100 bg-ink-50/40 px-5 py-4 text-xs text-ink-600">
                    {booking.specialRequirements ? (
                      <p>
                        <strong className="text-ink-800">Special requirements:</strong>{" "}
                        {booking.specialRequirements}
                      </p>
                    ) : null}
                    {booking.rejectionReason ? (
                      <p className="text-red-600">
                        <strong>Rejection reason:</strong> {booking.rejectionReason}
                      </p>
                    ) : null}
                    {booking.managerSnapshot ? (
                      <p>
                        <strong className="text-ink-800">Catering partner:</strong>{" "}
                        {booking.managerSnapshot.businessName ||
                          booking.managerSnapshot.name}
                        {booking.managerSnapshot.businessPhone
                          ? ` · ${booking.managerSnapshot.businessPhone}`
                          : ""}
                      </p>
                    ) : null}
                    {booking.menuSnapshot?.length ? (
                      <div>
                        <p className="font-semibold text-ink-800">Included menu:</p>
                        <ul className="mt-1 list-disc space-y-0.5 pl-5">
                          {booking.menuSnapshot.map((item, index) => (
                            <li key={`${item.name}-${index}`}>
                              {item.name}
                              {item.category ? ` (${item.category})` : ""}
                            </li>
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
          <h3 className="text-base font-semibold text-ink-950">
            Submit review{reviewBooking ? ` for ${reviewBooking.packageName}` : ""}
          </h3>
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
              <Button type="submit" disabled={busyId === reviewBookingId}>
                Submit Review
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setReviewBookingId(null)}
              >
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-ink-950">
            Payment history
          </h2>
          <p className="text-xs text-ink-500">
            All payments are verified on the server before status updates.
          </p>
        </div>
        <PaymentHistory
          transactions={transactions}
          loading={false}
          error={historyError}
          onRetry={() => void loadData()}
        />
      </Card>

      {payingBooking ? (
        <PaymentDialog
          booking={payingBooking}
          gateways={gateways}
          gatewayError={gatewayError}
          selectedGateway={selectedGateway}
          onSelectGateway={setSelectedGateway}
          onClose={closePaymentDialog}
          onConfirm={(booking, gateway) =>
            void handleInitiatePayment(booking, gateway)
          }
          onRetryGateways={() => void refreshGateways()}
          busy={busyId === payingBooking.id}
          error={paymentError}
        />
      ) : null}
    </div>
  );
}
