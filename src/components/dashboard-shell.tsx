"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarDays,
  ChefHat,
  CreditCard,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  Settings,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { authClient, safeSignOut } from "@/lib/auth-client";
import { normalizeRole, roleLabels, type UserRole } from "@/lib/roles";
import { cn } from "@/lib/utils";
import { Brand } from "@/components/brand";
import { buttonStyles } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

type NavItem = { href: string; label: string; icon: typeof LayoutDashboard };

const navByRole: Record<UserRole, NavItem[]> = {
  customer: [
    { href: "/dashboard/customer", label: "Overview", icon: LayoutDashboard },
    { href: "/dashboard/customer/packages", label: "Explore packages", icon: Package },
    { href: "/dashboard/customer/bookings", label: "My bookings", icon: CalendarDays },
    { href: "/dashboard/customer/profile", label: "Profile", icon: Settings },
  ],
  manager: [
    { href: "/dashboard/manager", label: "Overview", icon: LayoutDashboard },
    { href: "/dashboard/manager/packages", label: "Packages", icon: Package },
    { href: "/dashboard/manager/bookings", label: "Booking requests", icon: CalendarDays },
    { href: "/dashboard/manager/events", label: "Events", icon: ChefHat },
    { href: "/dashboard/manager/payments", label: "Payments", icon: CreditCard },
    { href: "/dashboard/manager/profile", label: "Profile", icon: Settings },
  ],
  admin: [
    { href: "/dashboard/admin", label: "Overview", icon: LayoutDashboard },
    { href: "/dashboard/admin/managers", label: "Managers", icon: ChefHat },
    { href: "/dashboard/admin/customers", label: "Customers", icon: Users },
    { href: "/dashboard/admin/packages", label: "Packages", icon: Package },
    { href: "/dashboard/admin/categories", label: "Categories", icon: Settings },
    { href: "/dashboard/admin/bookings", label: "Bookings", icon: CalendarDays },
    { href: "/dashboard/admin/transactions", label: "Transactions", icon: CreditCard },
    { href: "/dashboard/admin/messages", label: "Messages", icon: MessageSquare },
    { href: "/dashboard/admin/change-password", label: "Change password", icon: KeyRound },
    { href: "/dashboard/admin/profile", label: "Profile", icon: Settings },
  ],
};

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data, isPending } = authClient.useSession();
  const [sidebarState, setSidebarState] = useState<{ path: string; open: boolean }>({
    path: pathname,
    open: false,
  });
  const [signingOut, setSigningOut] = useState(false);

  const sidebarOpen = sidebarState.path === pathname && sidebarState.open;
  const role = normalizeRole(pathname.split("/")[2]) ?? normalizeRole(data?.user?.role) ?? "customer";
  const links = navByRole[role];
  const user = data?.user;

  function setSidebarOpen(open: boolean) {
    setSidebarState({ path: pathname, open });
  }

  async function handleSignOut() {
    setSigningOut(true);
    const result = await safeSignOut();
    setSigningOut(false);
    if (result?.error) {
      toast.error(result.error.message ?? "Logout failed.");
      return;
    }
    toast.success("You have been signed out.");
    router.push("/");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen bg-ink-50">
      {sidebarOpen ? (
        <button
          type="button"
          aria-label="Close sidebar overlay"
          className="fixed inset-0 z-30 bg-ink-950/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-ink-100 bg-white transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-18 items-center justify-between border-b border-ink-100 px-5 py-4">
          <Brand compact />
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-2 text-ink-500 hover:bg-ink-50 lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="px-5 py-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">{roleLabels[role]} workspace</p>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-6" aria-label="Dashboard navigation">
          {links.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || (href !== `/dashboard/${role}` && pathname.startsWith(`${href}/`));
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition",
                  active ? "bg-brand-50 text-brand-700" : "text-ink-600 hover:bg-ink-50 hover:text-ink-950"
                )}
                aria-current={active ? "page" : undefined}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-ink-100 p-4">
          <Link href="/" className={buttonStyles({ variant: "ghost", size: "sm", fullWidth: true })}>Back to website</Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-18 items-center justify-between gap-4 border-b border-ink-100 bg-white/90 px-4 py-3 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-ink-200 text-ink-700 lg:hidden"
              aria-label="Open sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-sm font-semibold text-ink-950">{roleLabels[role]} dashboard</p>
              <p className="hidden text-xs text-ink-500 sm:block">Manage your CaterPro workspace</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isPending ? <Spinner className="text-ink-500" /> : (
              <>
                <div className="hidden text-right sm:block">
                  <p className="text-sm font-medium text-ink-900">{user?.name || "Member"}</p>
                  <p className="text-xs text-ink-500">{roleLabels[role]}</p>
                </div>
                {user?.image ? (
                  <Image src={user.image} alt="Profile" width={36} height={36} unoptimized className="h-9 w-9 rounded-full object-cover" />
                ) : (
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">
                    {(user?.name || "U").slice(0, 1).toUpperCase()}
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={signingOut}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-ink-200 text-ink-600 transition hover:border-red-200 hover:text-red-600 disabled:opacity-60"
                  aria-label="Logout"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
