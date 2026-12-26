const PAYMENT_RETURN_KEYS = [
  "payment",
  "tran_id",
  "val_id",
  "session_id",
  "bookingId",
  "gateway",
  "status",
] as const;

function cleanValue(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, 2048);
}

/**
 * Collects the payment callback fields a browser may receive either in the
 * query string (GET/Stripe) or in an SSLCommerz form POST body. Form fields
 * take precedence because gateways append the authoritative tran_id/val_id
 * when redirecting the customer back.
 */
export function collectPaymentReturnParams(
  query: URLSearchParams,
  formData?: FormData | null,
): URLSearchParams {
  const collected = new URLSearchParams();
  for (const key of PAYMENT_RETURN_KEYS) {
    const value = cleanValue(query.get(key));
    if (value) collected.set(key, value);
  }
  if (formData) {
    for (const key of PAYMENT_RETURN_KEYS) {
      const value = cleanValue(formData.get(key));
      if (value) collected.set(key, value);
    }
  }
  return collected;
}
