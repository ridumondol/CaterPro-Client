import { NextResponse } from "next/server";
import { getSocialProviders } from "@/lib/auth";

export function GET() {
  const providers = getSocialProviders();
  return NextResponse.json(
    { google: Boolean(providers.google) },
    { headers: { "Cache-Control": "no-store" } }
  );
}
