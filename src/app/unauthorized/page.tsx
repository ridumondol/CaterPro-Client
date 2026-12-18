import type { Metadata } from "next";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { Brand } from "@/components/brand";
import { Card } from "@/components/ui/card";
import { buttonStyles } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Unauthorized",
  description: "You do not have permission to access this CaterPro area.",
};

export default function UnauthorizedPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-ink-50 p-6">
      <Card className="w-full max-w-xl p-8 text-center sm:p-12">
        <div className="flex justify-center"><Brand /></div>
        <span className="mx-auto mt-8 flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-700">
          <ShieldAlert className="h-7 w-7" aria-hidden="true" />
        </span>
        <h1 className="mt-5 text-2xl font-semibold text-ink-950">You do not have access to this area</h1>
        <p className="mt-3 text-sm leading-7 text-ink-600">
          This page is reserved for a different account role. Your session remains active, and backend authorization still controls every protected request.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/dashboard" className={buttonStyles({ size: "lg" })}>Open my dashboard</Link>
          <Link href="/" className={buttonStyles({ variant: "secondary", size: "lg" })}>Return home</Link>
        </div>
      </Card>
    </div>
  );
}
