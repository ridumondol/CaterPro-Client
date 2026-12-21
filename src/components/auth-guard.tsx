"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { authClient, safeSignOut } from "@/lib/auth-client";
import { apiFetch, getAccessToken } from "@/lib/api";
import { dashboardPathForRole, normalizeRole, roleLabels, type UserRole } from "@/lib/roles";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";

interface AuthGuardProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

interface DashboardProfile {
  name: string;
  email: string;
  role: UserRole;
}

type GuardStatus = "checking" | "unauthenticated" | "forbidden" | "error" | "ready";

interface MeResponse {
  data?: {
    name?: string;
    email?: string;
    role?: unknown;
  };
}

function zonePathForRole(role: UserRole): string {
  return role === "manager" ? "/auth/manager-zone" : `/auth/${role}-zone`;
}

export function AuthGuard({ children, allowedRoles }: AuthGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { data, isPending } = authClient.useSession();
  const [status, setStatus] = useState<GuardStatus>("checking");
  const [profile, setProfile] = useState<DashboardProfile | null>(null);
  const [message, setMessage] = useState("");

  const hasSession = Boolean(data?.session);
  const expectedRole = normalizeRole(pathname.split("/")[2]);
  const effectiveStatus: GuardStatus = isPending
    ? "checking"
    : !hasSession
      ? "unauthenticated"
      : status;

  useEffect(() => {
    if (isPending || !hasSession) return;

    let active = true;

    async function verify() {
      await Promise.resolve();
      setStatus("checking");
      setMessage("");
      try {
        const token = await getAccessToken();
        if (!token) {
          if (active) {
            setMessage("We could not prepare secure API access. Please try again.");
            setStatus("error");
          }
          return;
        }

        const meResponse = await apiFetch("/auth/me");
        if (meResponse.status === 401) {
          const payload = (await meResponse.clone().json().catch(() => null)) as
            | { code?: string }
            | null;
          const genuineSessionError =
            payload?.code === "INVALID_TOKEN" ||
            payload?.code === "USER_NOT_FOUND";
          if (!genuineSessionError) {
            if (active) {
              setMessage("We could not verify your session with the server. Please try again.");
              setStatus("error");
            }
            return;
          }
          if (active) {
            await safeSignOut();
            toast.info("Your previous session has expired. Please sign in again.");
            setStatus("unauthenticated");
            router.replace(`/login?next=${encodeURIComponent(pathname)}`);
          }
          return;
        }
        if (!meResponse.ok) throw new Error("Unable to verify your session.");

        const mePayload = (await meResponse.json().catch(() => null)) as MeResponse | null;
        const role = normalizeRole(mePayload?.data?.role);
        if (!role) throw new Error("Your account has an unrecognised role.");

        const zoneResponse = await apiFetch(zonePathForRole(role));
        if (zoneResponse.status === 403) {
          if (active) setStatus("forbidden");
          return;
        }
        if (!zoneResponse.ok) throw new Error("Unable to verify your dashboard permissions.");
        if (!active) return;

        setProfile({
          name: mePayload?.data?.name ?? "Member",
          email: mePayload?.data?.email ?? "",
          role,
        });

        if (expectedRole && expectedRole !== role) {
          setStatus("forbidden");
          return;
        }
        if (allowedRoles && !allowedRoles.includes(role)) {
          setStatus("forbidden");
          return;
        }

        setStatus("ready");
      } catch {
        if (!active) return;
        setMessage("We could not verify your session with the server. Please try again.");
        setStatus("error");
      }
    }

    void verify();

    return () => {
      active = false;
    };
  }, [allowedRoles, expectedRole, hasSession, isPending, pathname, router]);

  useEffect(() => {
    if (isPending || hasSession) return;
    router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [hasSession, isPending, pathname, router]);

  if (effectiveStatus !== "ready") {
    return (
      <>
        {effectiveStatus === "checking" || effectiveStatus === "unauthenticated" ? (
          <div className="flex min-h-[60vh] items-center justify-center">
            <Spinner label="Preparing your dashboard" className="text-brand-700" />
          </div>
        ) : effectiveStatus === "error" ? (
          <div className="container-shell py-20">
            <Card className="mx-auto max-w-lg p-8 text-center">
              <h1 className="text-xl font-semibold text-ink-950">Session check failed</h1>
              <p className="mt-3 text-sm leading-7 text-ink-600">
                {message || "We could not verify your session. Please try again."}
              </p>
              <Button className="mt-6" onClick={() => router.refresh()}>Try again</Button>
            </Card>
          </div>
        ) : (
          (() => {
            const role = profile?.role ?? expectedRole ?? "customer";
            return (
              <div className="container-shell py-20">
                <Card className="mx-auto max-w-lg p-8 text-center">
                  <ShieldAlert className="mx-auto h-8 w-8 text-brand-600" aria-hidden="true" />
                  <h1 className="mt-4 text-xl font-semibold text-ink-950">This area is not available to your role</h1>
                  <p className="mt-3 text-sm leading-7 text-ink-600">
                    You are signed in as {roleLabels[role]}. Backend authorization rules still apply to every API request.
                  </p>
                  <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                    <Link href={dashboardPathForRole(role)} className={buttonStyles({ size: "lg" })}>
                      Go to my dashboard
                    </Link>
                    <Link href="/unauthorized" className={buttonStyles({ variant: "secondary", size: "lg" })}>
                      Learn more
                    </Link>
                  </div>
                </Card>
              </div>
            );
          })()
        )}
        <div hidden aria-hidden="true">
          {children}
        </div>
      </>
    );
  }

  return <>{children}</>;
}
