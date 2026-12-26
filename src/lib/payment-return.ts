import { NextResponse, type NextRequest } from "next/server";

export async function redirectPaymentCallback(
  request: NextRequest,
  outcome: "success" | "failure" | "cancel",
): Promise<NextResponse> {
  const target = request.nextUrl.clone();
  target.pathname = "/dashboard/customer/bookings";

  let formTranId = "";
  let formValId = "";
  if (request.method === "POST") {
    const form = await request.formData().catch(() => null);
    if (form) {
      const tran = form.get("tran_id");
      const val = form.get("val_id");
      if (typeof tran === "string") formTranId = tran.trim();
      if (typeof val === "string") formValId = val.trim();
    }
  }

  // Stripe Checkout returns the Checkout Session ID as session_id.
  const sessionId = request.nextUrl.searchParams.get("session_id");
  if (sessionId && !target.searchParams.get("val_id")) {
    target.searchParams.set("val_id", sessionId);
  }

  target.searchParams.set("payment", outcome);
  if (formTranId && !target.searchParams.get("tran_id")) {
    target.searchParams.set("tran_id", formTranId);
  }
  if (formValId && !target.searchParams.get("val_id")) {
    target.searchParams.set("val_id", formValId);
  }

  return NextResponse.redirect(target, 303);
}
