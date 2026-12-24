import type { NextRequest } from "next/server";
import { redirectPaymentCallback } from "@/lib/payment-return";

export async function GET(request: NextRequest) {
  return redirectPaymentCallback(request, "failure");
}

export async function POST(request: NextRequest) {
  return redirectPaymentCallback(request, "failure");
}
