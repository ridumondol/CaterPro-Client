import { NextResponse, type NextRequest } from "next/server";

function redirectToBookings(request: NextRequest) {
  const target = request.nextUrl.clone();
  target.pathname = "/dashboard/customer/bookings";
  // 303 makes a gateway POST follow with GET, so the dashboard page is rendered.
  return NextResponse.redirect(target, 303);
}

export async function GET(request: NextRequest) {
  return redirectToBookings(request);
}

export async function POST(request: NextRequest) {
  // SSLCommerz posts form fields; they are not needed for the redirect because
  // the callback query already carries payment status and tran_id. Finalization
  // is performed by the Express IPN handler, not by this browser redirect.
  await request.formData().catch(() => null);
  return redirectToBookings(request);
}
