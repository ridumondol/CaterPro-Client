import type {
  BookingRecord,
  PaymentGatewayRecord,
  PaymentMethod,
} from "./caterpro-api";

export type PaymentAction = "pay" | "retry" | "resume" | null;

export interface PaymentEligibility {
  action: PaymentAction;
  canPayNow: boolean;
  hint: string;
}

const PAYABLE_BOOKING_STATUSES = new Set([
  "Confirmed",
  "Preparation",
  "In Progress",
  "Completed",
]);

/**
 * Determines what payment action is allowed for a booking.
 * Online payment is available after the team confirms a booking and while it
 * remains active. A Paid or Refunded booking must never offer another payment.
 */
export function getPaymentEligibility(
  booking: Pick<BookingRecord, "status" | "paymentStatus">,
): PaymentEligibility {
  if (!PAYABLE_BOOKING_STATUSES.has(booking.status)) {
    return {
      action: null,
      canPayNow: false,
      hint:
        booking.paymentStatus === "Paid"
          ? "Payment for this booking has been verified."
          : "Payment becomes available once the booking is confirmed.",
    };
  }
  if (
    booking.paymentStatus === "Unpaid" ||
    booking.paymentStatus === "Awaiting Payment"
  ) {
    return {
      action: "pay",
      canPayNow: booking.paymentStatus === "Unpaid",
      hint: "Your booking is confirmed. Complete the payment securely online.",
    };
  }
  if (booking.paymentStatus === "Failed") {
    return {
      action: "retry",
      canPayNow: false,
      hint: "Your previous payment attempt did not complete. You can retry securely.",
    };
  }
  if (booking.paymentStatus === "Pending") {
    return {
      action: "resume",
      canPayNow: false,
      hint: "A payment is pending. Resume checkout to complete it, or start a new attempt if your session expired.",
    };
  }
  if (booking.paymentStatus === "Paid") {
    return {
      action: null,
      canPayNow: false,
      hint: "Payment received and verified. No further payment is needed.",
    };
  }
  if (booking.paymentStatus === "Refunded") {
    return {
      action: null,
      canPayNow: false,
      hint: "This payment has been refunded.",
    };
  }
  return { action: null, canPayNow: false, hint: "" };
}

/**
 * Keeps the current gateway selection when it is still available, otherwise
 * falls back to the first configured provider.
 */
export function pickDefaultGateway(
  gateways: PaymentGatewayRecord[],
  current: PaymentMethod,
): PaymentMethod {
  const available = gateways.filter((gateway) => gateway.available);
  if (available.some((gateway) => gateway.method === current)) return current;
  return available[0]?.method ?? "SSLCommerz";
}
