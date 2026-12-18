import Link from "next/link";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonStyles } from "@/components/ui/button";
import type { UserRole } from "@/lib/roles";

interface OverviewConfig {
  title: string;
  description: string;
  metrics: string[];
  emptyTitle: string;
  emptyDescription: string;
}

const overviews: Record<UserRole, OverviewConfig> = {
  customer: {
    title: "Customer overview",
    description: "Keep track of your catering requests, confirmed events, and payments in one place.",
    metrics: [
      "Total Bookings",
      "Pending Requests",
      "Confirmed Bookings",
      "Completed Events",
      "Total Amount Paid",
    ],
    emptyTitle: "No recent booking activity",
    emptyDescription: "Booking activity will appear here after the booking API is connected. No sample records are shown.",
  },
  manager: {
    title: "Catering manager overview",
    description: "See the health of your packages, incoming requests, events, and revenue.",
    metrics: [
      "Total Catering Packages",
      "Total Booking Requests",
      "Confirmed Bookings",
      "Completed Events",
      "Total Revenue",
      "Completed Events Awaiting Payment",
      "Total Revenue Received",
      "Successful Transactions",
    ],
    emptyTitle: "No recent requests to display",
    emptyDescription: "Incoming requests and event updates will appear here once the booking API is connected.",
  },
  admin: {
    title: "Admin overview",
    description: "Monitor platform growth, catering activity, and payment health across CaterPro.",
    metrics: [
      "Total Registered Customers",
      "Total Catering Managers",
      "Total Catering Packages",
      "Total Bookings",
      "Total Completed Events",
      "Total Revenue Received",
    ],
    emptyTitle: "No platform activity to display",
    emptyDescription: "Platform-wide activity will appear here when the monitoring APIs are connected.",
  },
};

export function DashboardOverview({ role }: { role: UserRole }) {
  const config = overviews[role];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink-950 sm:text-3xl">{config.title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-7 text-ink-600">{config.description}</p>
      </div>

      <div className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm leading-6 text-amber-900">
        Statistics are waiting for their backend endpoints. Values are shown as placeholders instead of sample numbers.
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {config.metrics.map((metric) => (
          <Card key={metric} className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">{metric}</p>
            <p className="mt-4 text-3xl font-semibold text-ink-300" aria-label="No data available">—</p>
            <p className="mt-2 text-xs text-ink-400">Awaiting backend data</p>
          </Card>
        ))}
      </div>

      <Card className="p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-ink-950">Recent activity</h2>
        <div className="mt-5">
          <EmptyState
            title={config.emptyTitle}
            description={config.emptyDescription}
            action={
              role === "customer" ? (
                <Link href="/packages" className={buttonStyles({ variant: "secondary" })}>
                  Explore catering packages
                </Link>
              ) : null
            }
          />
        </div>
      </Card>
    </div>
  );
}
