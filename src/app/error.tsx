"use client";

import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Button, buttonStyles } from "@/components/ui/button";

export default function Error({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-ink-50 p-6">
      <Card className="w-full max-w-lg p-8 text-center">
        <h1 className="text-2xl font-semibold text-ink-950">Something went wrong</h1>
        <p className="mt-3 text-sm leading-7 text-ink-600">
          We could not load this page. Try again, or return to the homepage and continue from there.
        </p>
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <Button onClick={retry}>Try again</Button>
          <Link href="/" className={buttonStyles({ variant: "secondary" })}>Back to homepage</Link>
        </div>
      </Card>
    </div>
  );
}
