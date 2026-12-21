"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, LayoutDashboard, LogOut, Menu, UserRound, X } from "lucide-react";
import { toast } from "sonner";
import { authClient, safeSignOut } from "@/lib/auth-client";
import { dashboardPathForRole, normalizeRole, roleLabels, type UserRole } from "@/lib/roles";
import { cn } from "@/lib/utils";
import { Brand } from "@/components/brand";
import { buttonStyles } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/packages", label: "Catering Services" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact" },
];

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { data, isPending } = authClient.useSession();
  const [menuState, setMenuState] = useState<{ path: string; mobile: boolean; profile: boolean }>({
    path: pathname,
    mobile: false,
    profile: false,
  });
  const [signingOut, setSigningOut] = useState(false);

  const mobileOpen = menuState.path === pathname && menuState.mobile;
  const profileOpen = menuState.path === pathname && menuState.profile;
  const session = data?.session;
  const user = data?.user;
  const role: UserRole | null = normalizeRole(user?.role);
  const dashboardHref = role ? dashboardPathForRole(role) : "/dashboard";

  function toggleMobile() {
    setMenuState({ path: pathname, mobile: !mobileOpen, profile: false });
  }

  function toggleProfile() {
    setMenuState({ path: pathname, mobile: false, profile: !profileOpen });
  }

  async function handleSignOut() {
    setSigningOut(true);
    const result = await safeSignOut();
    setSigningOut(false);
    if (result?.error) {
      toast.error(result.error.message ?? "Logout failed. Please try again.");
      return;
    }
    toast.success("You have been signed out.");
    router.push("/");
    router.refresh();
  }

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <header className="sticky top-0 z-50 border-b border-ink-100/80 bg-background/90 backdrop-blur-lg">
      <div className="container-shell flex h-18 items-center justify-between gap-6 py-3">
        <Brand />

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "rounded-full px-4 py-2 text-sm font-medium transition",
                isActive(link.href)
                  ? "bg-brand-50 text-brand-700"
                  : "text-ink-600 hover:bg-ink-50 hover:text-ink-950"
              )}
              aria-current={isActive(link.href) ? "page" : undefined}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          {isPending ? (
            <Spinner className="text-ink-500" />
          ) : session && user ? (
            <>
              <Link href={dashboardHref} className={buttonStyles({ variant: "ghost", size: "sm" })}>
                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                Dashboard
              </Link>
              <div className="relative">
                <button
                  type="button"
                  onClick={toggleProfile}
                  className="flex items-center gap-2 rounded-full border border-ink-200 bg-white py-1 pl-1 pr-2 text-sm text-ink-700 shadow-sm transition hover:border-brand-300"
                  aria-haspopup="menu"
                  aria-expanded={profileOpen}
                >
                  {user.image ? (
                    <Image
                      src={user.image}
                      alt="Profile"
                      width={30}
                      height={30}
                      unoptimized
                      className="h-8 w-8 rounded-full object-cover"
                    />
                  ) : (
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">
                      {initials(user.name || user.email)}
                    </span>
                  )}
                  <span className="max-w-28 truncate font-medium">{user.name || "Account"}</span>
                  <ChevronDown className="h-4 w-4 text-ink-400" aria-hidden="true" />
                </button>
                {profileOpen ? (
                  <div
                    role="menu"
                    className="absolute right-0 mt-3 w-60 rounded-2xl border border-ink-100 bg-white p-2 shadow-xl"
                  >
                    <div className="border-b border-ink-100 px-3 py-3">
                      <p className="truncate text-sm font-semibold text-ink-950">{user.name}</p>
                      <p className="mt-0.5 text-xs text-ink-500">{role ? roleLabels[role] : "Member"}</p>
                    </div>
                    <Link role="menuitem" href={dashboardHref} className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-ink-700 hover:bg-ink-50">
                      <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                      My dashboard
                    </Link>
                    <Link role="menuitem" href={`${dashboardHref}/profile`} className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-ink-700 hover:bg-ink-50">
                      <UserRound className="h-4 w-4" aria-hidden="true" />
                      Profile settings
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleSignOut}
                      disabled={signingOut}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm text-red-600 hover:bg-red-50 disabled:opacity-60"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      {signingOut ? "Signing out..." : "Logout"}
                    </button>
                  </div>
                ) : null}
              </div>
            </>
          ) : (
            <>
              <Link href="/login" className={buttonStyles({ variant: "ghost", size: "sm" })}>
                Login
              </Link>
              <Link href="/register" className={buttonStyles({ variant: "primary", size: "sm" })}>
                Register
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-ink-200 bg-white text-ink-700 lg:hidden"
          onClick={toggleMobile}
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={mobileOpen}
          aria-controls="mobile-navigation"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen ? (
        <div id="mobile-navigation" className="border-t border-ink-100 bg-white lg:hidden">
          <nav className="container-shell flex flex-col gap-1 py-4" aria-label="Mobile navigation">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded-xl px-4 py-3 text-sm font-medium",
                  isActive(link.href) ? "bg-brand-50 text-brand-700" : "text-ink-700 hover:bg-ink-50"
                )}
              >
                {link.label}
              </Link>
            ))}
            <div className="mt-3 flex flex-col gap-2 border-t border-ink-100 pt-4">
              {session && user ? (
                <>
                  <Link href={dashboardHref} className={buttonStyles({ variant: "primary", fullWidth: true })}>
                    Dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    disabled={signingOut}
                    className={buttonStyles({ variant: "secondary", fullWidth: true })}
                  >
                    {signingOut ? "Signing out..." : "Logout"}
                  </button>
                </>
              ) : (
                <>
                  <Link href="/login" className={buttonStyles({ variant: "secondary", fullWidth: true })}>
                    Login
                  </Link>
                  <Link href="/register" className={buttonStyles({ variant: "primary", fullWidth: true })}>
                    Register
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
