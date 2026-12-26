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
 * Keeps only known payment callback fields and bounds each value. Form fields
 * take precedence over query fields because the gateway supplies the
 * authoritative transaction and validation IDs in its form POST.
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
