import Link from "next/link";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonStyles } from "@/components/ui/button";
import type { UserRole } from "@/lib/roles";

interface SectionConfig {
  title: string;
  description: string;
  emptyTitle: string;
  emptyDescription: string;
  actionHref?: string;
  actionLabel?: string;
}

const sections: Record<UserRole, Record<string, SectionConfig>> = {
  customer: {
    packages: {
      title: "Explore catering packages",
      description: "Browse published packages, compare menus, and open package details before requesting a booking.",
      emptyTitle: "No package feed connected yet",
      emptyDescription: "Packages will appear here when the catalogue endpoint is available. You can still browse the live public catalogue.",
      actionHref: "/packages",
      actionLabel: "Browse public packages",
    },
    bookings: {
      title: "My bookings",
      description: "Review submitted requests, confirmed events, payment status, and booking progress.",
      emptyTitle: "No booking records to show",
      emptyDescription: "Your bookings will appear here after the booking endpoint is connected. No sample bookings are displayed.",
    },
    profile: {
      title: "Profile settings",
      description: "View and maintain the personal information linked to your customer account.",
      emptyTitle: "Profile editing is not connected yet",
      emptyDescription: "The verified profile from the auth API is used by the dashboard shell. Editing will be enabled with its dedicated endpoint.",
    },
  },
  manager: {
    packages: {
      title: "Manage catering packages",
      description: "Create, update, and organise the packages, menus, and pricing for your catering business.",
      emptyTitle: "Package management is awaiting its API",
      emptyDescription: "Published packages will be listed here when the manager package endpoints are available.",
    },
    bookings: {
      title: "Booking requests",
      description: "Review incoming customer requests with event details and server-calculated totals.",
      emptyTitle: "No requests to review",
      emptyDescription: "Booking requests will appear here once the manager booking endpoint is connected.",
    },
    events: {
      title: "Confirmed events",
      description: "Track upcoming, ongoing, and completed catering events and their progress.",
      emptyTitle: "No confirmed events to show",
      emptyDescription: "Confirmed events will appear here when the event endpoint is connected.",
    },
    payments: {
      title: "Payment and revenue overview",
      description: "Monitor received revenue, pending payments, and completed events awaiting customer payment.",
      emptyTitle: "No payment records to show",
      emptyDescription: "Payment records will appear here after the payment endpoint is connected. Managers cannot mark payments as paid.",
    },
    profile: {
      title: "Business and profile settings",
      description: "Maintain your business details, contact information, and personal profile.",
      emptyTitle: "Business profile editing is not connected yet",
      emptyDescription: "Profile editing will be enabled when the profile update endpoint is available for this workspace.",
    },
  },
  admin: {
    managers: {
      title: "Catering managers",
      description: "Review catering businesses, their packages, and booking activity.",
      emptyTitle: "Manager directory is not connected yet",
      emptyDescription: "Registered catering managers will appear here when the admin management API is available.",
    },
    customers: {
      title: "Customers",
      description: "Search registered customers and review their account information.",
      emptyTitle: "Customer directory is not connected yet",
      emptyDescription: "Registered customers will appear here when the admin management API is available.",
    },
    packages: {
      title: "Platform packages",
      description: "Review, filter, and moderate catering packages published across the platform.",
      emptyTitle: "No package moderation feed connected yet",
      emptyDescription: "Platform packages will appear here when the admin package endpoint is available.",
      actionHref: "/packages",
      actionLabel: "View public catalogue",
    },
    categories: {
      title: "Catering categories",
      description: "Organise the service categories used across the platform.",
      emptyTitle: "Category management is not connected yet",
      emptyDescription: "Categories will appear here when the category API is available.",
    },
    bookings: {
      title: "All bookings",
      description: "Monitor booking requests and statuses across customers and catering managers.",
      emptyTitle: "No booking feed connected yet",
      emptyDescription: "Platform bookings will appear here when the admin booking endpoint is available.",
    },
    transactions: {
      title: "Transactions",
      description: "Monitor successful, pending, failed, and refunded payment records.",
      emptyTitle: "No transaction feed connected yet",
      emptyDescription: "Transactions will appear here when the admin payment endpoint is available. Statuses are verified on the backend.",
    },
    profile: {
      title: "Admin profile",
      description: "Review the account information for the signed-in administrator.",
      emptyTitle: "Profile editing is not connected yet",
      emptyDescription: "The verified profile from the auth API is used by the dashboard shell. Editing will be enabled with its dedicated endpoint.",
    },
  },
};

interface DashboardSectionProps {
  role: UserRole;
  section: string[];
}

export function DashboardSection({ role, section }: DashboardSectionProps) {
  const key = section[0] ?? "";
  const config = sections[role][key];
  if (!config) notFound();

  const detailId = section[1];
  const isBookingDetail = key === "bookings" && Boolean(detailId);
  const isPackageDetail = key === "packages" && Boolean(detailId);
  const title = isBookingDetail
    ? "Booking / Quotation details"
    : isPackageDetail
      ? "Package details"
      : config.title;

  const description = isBookingDetail
    ? `Server-owned booking record ${detailId}. Prices and payment status cannot be changed from this page.`
    : config.description;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink-950 sm:text-3xl">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-7 text-ink-600">{description}</p>
      </div>

      <Card className="p-5 sm:p-6">
        <EmptyState
          title={config.emptyTitle}
          description={config.emptyDescription}
          action={
            config.actionHref && config.actionLabel ? (
              <Link href={config.actionHref} className={buttonStyles({ variant: "secondary" })}>
                {config.actionLabel}
              </Link>
            ) : null
          }
        />
      </Card>
    </div>
  );
}
