"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { resolveDashboardPath } from "@/lib/dashboard";
import { normalizeRole } from "@/lib/roles";
import { Spinner } from "@/components/ui/spinner";

export function DashboardRedirect() {
  const router = useRouter();
  const { data, isPending } = authClient.useSession();
  const sessionRole = normalizeRole(data?.user?.role);

  useEffect(() => {
    if (isPending || !data?.session) return;
    let active = true;
    resolveDashboardPath(sessionRole ?? "customer").then((path) => {
      if (active) router.replace(path);
    });
    return () => {
      active = false;
    };
  }, [data?.session, isPending, router, sessionRole]);

  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <Spinner label="Opening your dashboard" className="text-brand-700" />
    </div>
  );
}
