import { NextResponse, type NextRequest } from "next/server";
import { collectPaymentReturnParams } from "./payment-return-params.ts";

export async function redirectPaymentCallback(
  request: NextRequest,
  outcome: "success" | "failure" | "cancel",
): Promise<NextResponse> {
  const formData =
    request.method === "POST"
      ? await request.formData().catch(() => null)
      : null;
  const params = collectPaymentReturnParams(request.nextUrl.searchParams, formData);
  // The route determines the outcome; never let a callback-supplied field
  // override it. Stripe's session_id remains available for server verification.
  params.set("payment", outcome);

  const target = request.nextUrl.clone();
  target.pathname = "/dashboard/customer/bookings";
  target.search = params.toString();
  return NextResponse.redirect(target, 303);
}
