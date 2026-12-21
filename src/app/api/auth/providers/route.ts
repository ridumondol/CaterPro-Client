import { NextResponse } from "next/server";
import { getSocialProviders } from "@/lib/auth";

export function GET() {
  const providers = getSocialProviders();
  return NextResponse.json(
    {
      google: Boolean(providers.google),
      github: Boolean(providers.github),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
