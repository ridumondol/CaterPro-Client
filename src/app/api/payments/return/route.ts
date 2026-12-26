import { NextResponse, type NextRequest } from "next/server";
import { collectPaymentReturnParams } from "@/lib/payment-return-params";

function redirectToBookings(request: NextRequest, formData?: FormData | null) {
  const target = request.nextUrl.clone();
  target.pathname = "/dashboard/customer/bookings";
  // Keep only the known payment callback fields so the dashboard can verify or
  // report the outcome, then remove them from the browser URL.
  target.search = collectPaymentReturnParams(request.nextUrl.searchParams, formData).toString();
  // 303 makes a gateway POST follow with GET, so the dashboard page is rendered.
  return NextResponse.redirect(target, 303);
}

export async function GET(request: NextRequest) {
  return redirectToBookings(request);
}

export async function POST(request: NextRequest) {
  // SSLCommerz posts form fields containing tran_id/val_id; merge them with the
  // query parameters from the callback URL before redirecting to the dashboard.
  const formData = await request.formData().catch(() => null);
  return redirectToBookings(request, formData);
}
