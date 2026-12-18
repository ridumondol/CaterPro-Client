import Link from "next/link";
import { Brand } from "@/components/brand";
import { Card } from "@/components/ui/card";
import { buttonStyles } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-ink-50 p-6">
      <Card className="w-full max-w-xl p-8 text-center sm:p-12">
        <div className="flex justify-center"><Brand /></div>
        <p className="mt-8 text-6xl font-semibold tracking-tight text-brand-600">404</p>
        <h1 className="mt-3 text-2xl font-semibold text-ink-950">This page could not be found</h1>
        <p className="mt-3 text-sm leading-7 text-ink-600">
          The link may be outdated, or the page may have moved. Head back home or explore the catering packages instead.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/" className={buttonStyles({ size: "lg" })}>Return home</Link>
          <Link href="/packages" className={buttonStyles({ variant: "secondary", size: "lg" })}>
            Browse packages
          </Link>
        </div>
      </Card>
    </div>
  );
}
