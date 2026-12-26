"use client";

import { useCallback, useEffect, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { deriveAdminCustomersViewState } from "@/lib/admin-users";
import {
  ApiError,
  caterproApi,
  type AdminUserRecord,
  type BookingRecord,
  type CategoryRecord,
  type ContactMessageRecord,
  type TransactionRecord,
} from "@/lib/caterpro-api";
import type { CateringPackage } from "@/lib/packages";
import type { UserRole } from "@/lib/roles";
import { changePasswordSchema } from "@/lib/validation";
import { toFieldErrors } from "@/lib/form-errors";
import { MonthlyRevenueChart, PopularPackagesChart, StatusDistributionChart } from "@/components/dashboard/analytics-charts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";

const currency = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  maximumFractionDigits: 0,
});

export function AdminDashboardView({ section }: { section: string }) {
  if (section === "managers") return <AdminManagersSection />;
  if (section === "customers") return <AdminCustomersSection />;
  if (section === "categories") return <AdminCategoriesSection />;
  if (section === "packages") return <AdminPackagesSection />;
  if (section === "bookings") return <AdminBookingsSection />;
  if (section === "transactions") return <AdminTransactionsSection />;
  if (section === "messages") return <AdminMessagesSection />;
  if (section === "profile") return <AdminProfileSection />;
  if (section === "change-password") return <ChangePasswordSection />;
  return <AdminOverviewSection />;
}

function SectionErrorCard({
  title,
  message,
  onRetry,
}: {
  title: string;
  message: string;
  onRetry: () => void;
}) {
  return (
    <Card className="flex flex-col items-start gap-3 border-red-200 bg-red-50/70 p-6 text-sm text-red-900">
      <div>
        <p className="font-semibold">{title}</p>
        <p className="mt-1 text-xs text-red-700">{message}</p>
      </div>
      <Button size="sm" variant="secondary" onClick={onRetry}>
        Retry
      </Button>
    </Card>
  );
}

function AdminOverviewSection() {
  const [stats, setStats] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await caterproApi.getAdminAnalytics();
      setStats(data);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Could not load admin analytics.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadOverview();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadOverview]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Spinner />
      </div>
    );
  }

  if (error) {
    return (
      <SectionErrorCard
        title="Unable to load admin overview"
        message={error}
        onRetry={() => void loadOverview()}
      />
    );
  }

  const metrics = [
    { label: "Registered Customers", value: String(stats?.totalRegisteredCustomers ?? 0) },
    { label: "Catering Managers", value: String(stats?.totalCateringManagers ?? 0) },
    { label: "Catering Packages", value: String(stats?.totalPackages ?? 0) },
    { label: "Total Bookings", value: String(stats?.totalBookings ?? 0) },
    { label: "Completed Events", value: String(stats?.totalCompletedEvents ?? 0) },
    { label: "Total Revenue Received", value: currency.format(Number(stats?.totalRevenueReceived ?? 0)) },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink-950">Admin overview</h1>
        <p className="mt-1 text-sm text-ink-600">Platform-wide statistics and operational health.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {metrics.map((m) => (
          <Card key={m.label} className="p-5">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-500">{m.label}</p>
            <p className="mt-3 text-2xl font-bold text-ink-950">{m.value}</p>
          </Card>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <MonthlyRevenueChart data={stats?.monthlyRevenue} />
        <StatusDistributionChart data={stats?.bookingStatusDistribution} />
        <PopularPackagesChart data={stats?.popularPackages} />
      </div>
    </div>
  );
}

function AdminProfileSection() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [image, setImage] = useState("");
  const [createdAt, setCreatedAt] = useState<Date | null>(null);
  const [role, setRole] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    caterproApi
      .getMe()
      .then((user) => {
        if (!active) return;
        setName(typeof user.name === "string" ? user.name : "");
        setEmail(typeof user.email === "string" ? user.email : "");
        setPhone(typeof user.phone === "string" ? user.phone : "");
        setAddress(typeof user.address === "string" ? user.address : "");
        setImage(typeof user.image === "string" ? user.image : "");
        setRole((user.role ?? "") as string);
        setCreatedAt(
          typeof user.createdAt === "string" ? new Date(user.createdAt) : user.createdAt instanceof Date ? user.createdAt : null
        );
      })
      .catch((err) => {
        if (active) toast.error(err instanceof ApiError ? err.message : "Could not load profile.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await caterproApi.updateProfile({
        name,
        phone: phone || null,
        address: address || null,
        image: image || null,
      });
      toast.success("Admin profile updated.");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not update profile.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="flex justify-center py-16"><Spinner /></div>;

  return (
    <div className="space-y-6">
      <Card className="max-w-2xl p-6">
        <h1 className="text-xl font-semibold text-ink-950">Admin profile</h1>
        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <Field label="Full name" htmlFor="admin-name" required>
            <Input id="admin-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Email address" htmlFor="admin-email" required>
            <Input id="admin-email" type="email" value={email} readOnly />
          </Field>
          <Field label="Phone" htmlFor="admin-phone">
            <Input id="admin-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </Field>
          <Field label="Office/Location" htmlFor="admin-address">
            <Input id="admin-address" value={address} onChange={(e) => setAddress(e.target.value)} />
          </Field>
          <Field label="Profile image URL" htmlFor="admin-image">
            <Input id="admin-image" value={image} onChange={(e) => setImage(e.target.value)} placeholder="https://..." />
          </Field>
          <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save changes"}</Button>
        </form>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {createdAt && (
            <p className="text-sm text-ink-500">
              Account created: {new Date(createdAt).toLocaleDateString()}
            </p>
          )}
          {role && (
            <Badge>{role}</Badge>
          )}
        </div>
      </Card>
      <ChangePasswordSection />
    </div>
  );
}

function AdminManagersSection() {
  const [managers, setManagers] = useState<AdminUserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [creating, setCreating] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await caterproApi.getAdminUsers({ role: "manager" });
      setManagers(Array.isArray(data) ? data : []);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Could not load managers.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim() || password.length < 8 || !businessName.trim()) {
      toast.error("Name, email, password (min 8 chars), and business name are required.");
      return;
    }
    setCreating(true);
    try {
      await caterproApi.createManager({
        name: name.trim(),
        email: email.trim(),
        password,
        businessName: businessName.trim(),
      });
      toast.success("Catering manager created.");
      setName("");
      setEmail("");
      setPassword("");
      setBusinessName("");
      await loadData();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not create manager.");
    } finally {
      setCreating(false);
    }
  }

  async function toggleStatus(u: AdminUserRecord) {
    try {
      await caterproApi.changeUserStatus(u.id, !u.isActive);
      toast.success(`Manager ${u.isActive ? "deactivated" : "activated"}.`);
      await loadData();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not update status.");
    }
  }

  if (loading) return <div className="flex justify-center py-16"><Spinner /></div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight text-ink-950">Manage catering managers</h1>
      <Card className="p-6">
        <h2 className="text-base font-semibold text-ink-950">Authorize new catering manager</h2>
        <form onSubmit={handleCreate} className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="Name" htmlFor="am-name" required>
            <Input id="am-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Email" htmlFor="am-email" required>
            <Input id="am-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="Password" htmlFor="am-pass" required>
            <Input id="am-pass" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          <Field label="Business name" htmlFor="am-biz" required>
            <Input id="am-biz" value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
          </Field>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={creating}>{creating ? "Creating..." : "Create Manager"}</Button>
          </div>
        </form>
      </Card>

      {error ? (
        <SectionErrorCard title="Unable to load catering managers" message={error} onRetry={() => void loadData()} />
      ) : managers.length === 0 ? (
        <EmptyState title="No catering managers" description="Create a manager account above." />
      ) : (
        <div className="space-y-3">
          {managers.map((m) => (
            <Card key={m.id} className="p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-ink-950">{m.name} ({m.businessProfile?.businessName || m.businessName || "No business name"})</p>
                  <p className="text-xs text-ink-500">{m.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge>{m.isActive ? "Active" : "Inactive"}</Badge>
                  <Button size="sm" variant="ghost" onClick={() => setExpandedId(expandedId === m.id ? null : m.id)}>
                    {expandedId === m.id ? "Hide details" : "Details"}
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => toggleStatus(m)}>
                    {m.isActive ? "Deactivate" : "Activate"}
                  </Button>
                </div>
              </div>
              {expandedId === m.id ? (
                <div className="mt-3 border-t border-ink-100 pt-2 text-xs text-ink-600 space-y-1">
                  <p>Phone: {m.businessProfile?.businessPhone || m.phone || "Not provided"}</p>
                  <p>Address: {m.businessProfile?.businessAddress || m.address || "Not provided"}</p>
                  {m.businessProfile?.description ? <p>About: {m.businessProfile.description}</p> : null}
                </div>
              ) : null}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function AdminCustomersSection() {
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const limit = 20;
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"" | UserRole>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async (q = "", role: "" | UserRole = "", nextPage = 1) => {
    setLoading(true);
    setError(null);
    try {
      const result = await caterproApi.getAdminUsersPage({
        search: q || undefined,
        role: role || undefined,
        page: nextPage,
        limit,
      });
      setUsers(result.items);
      setTotal(result.total);
      setPage(result.page);
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Could not load users.";
      setError(message);
      setUsers([]);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  async function handleRoleChange(id: string, role: UserRole) {
    try {
      await caterproApi.changeUserRole(id, role);
      toast.success(`Role updated to ${role}.`);
      await loadData(search, roleFilter, page);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not change role.");
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / limit));
  const viewState = deriveAdminCustomersViewState({
    loading,
    error,
    itemsCount: users.length,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink-950">Manage users & customers</h1>
          {!loading && !error && (
            <p className="mt-1 text-xs text-ink-500">
              Showing {users.length} of {total} user{total === 1 ? "" : "s"}
            </p>
          )}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void loadData(search, roleFilter, 1);
          }}
          className="flex flex-wrap items-center gap-2"
        >
          <select
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(e) => {
              const nextRole = e.target.value as "" | UserRole;
              setRoleFilter(nextRole);
              void loadData(search, nextRole, 1);
            }}
            className="h-10 rounded-lg border border-ink-200 bg-white px-3 text-xs text-ink-800"
          >
            <option value="">All roles</option>
            <option value="customer">customer</option>
            <option value="manager">manager</option>
            <option value="admin">admin</option>
          </select>
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or email..." />
          <Button type="submit" size="sm">Search</Button>
        </form>
      </div>
      {viewState === "loading" ? (
        <div className="flex justify-center py-16"><Spinner /></div>
      ) : viewState === "error" ? (
        <Card className="flex flex-col items-start gap-3 border-red-200 bg-red-50/70 p-6 text-sm text-red-900">
          <div>
            <p className="font-semibold">Unable to load users</p>
            <p className="mt-1 text-xs text-red-700">{error}</p>
          </div>
          <Button size="sm" variant="secondary" onClick={() => void loadData(search, roleFilter, page)}>
            Retry
          </Button>
        </Card>
      ) : viewState === "empty" ? (
        <EmptyState
          title="No users found"
          description={search.trim() || roleFilter ? "Try a different search query or role filter." : "No registered users yet."}
        />
      ) : (
        <div className="space-y-4">
          <div className="space-y-3">
            {users.map((u) => (
              <Card key={u.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
                <div>
                  <p className="font-semibold text-ink-950">{u.name}</p>
                  <p className="text-xs text-ink-500">{u.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge>{u.role}</Badge>
                  <select
                    aria-label={`Change role for ${u.name}`}
                    value={u.role}
                    onChange={(e) => handleRoleChange(u.id, e.target.value as UserRole)}
                    className="h-9 rounded-lg border border-ink-200 bg-white px-2 text-xs"
                  >
                    <option value="customer">customer</option>
                    <option value="manager">manager</option>
                    <option value="admin">admin</option>
                  </select>
                </div>
              </Card>
            ))}
          </div>
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-ink-100 pt-4 text-xs text-ink-600">
              <span>
                Page {page} of {totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={page <= 1}
                  onClick={() => void loadData(search, roleFilter, page - 1)}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={page >= totalPages}
                  onClick={() => void loadData(search, roleFilter, page + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function AdminCategoriesSection() {
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await caterproApi.getAllCategoriesAdmin();
      setCategories(Array.isArray(data) ? data : []);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Could not load categories.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !description.trim()) return;
    try {
      await caterproApi.createCategory({ name: name.trim(), description: description.trim() });
      toast.success("Category created.");
      setName("");
      setDescription("");
      await loadData();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not create category.");
    }
  }

  async function handleToggleActive(c: CategoryRecord) {
    try {
      await caterproApi.updateCategory(c.id, { isActive: !c.isActive });
      toast.success(`Category ${c.isActive ? "deactivated" : "activated"}.`);
      await loadData();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not update category.");
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm("Delete this category?")) return;
    try {
      await caterproApi.deleteCategory(id);
      toast.success("Category deleted.");
      await loadData();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not delete category.");
    }
  }

  if (loading) return <div className="flex justify-center py-16"><Spinner /></div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight text-ink-950">Manage catering categories</h1>
      <Card className="p-6">
        <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-2">
          <Field label="Category name" htmlFor="cat-name" required>
            <Input id="cat-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Description" htmlFor="cat-desc" required>
            <Input id="cat-desc" value={description} onChange={(e) => setDescription(e.target.value)} />
          </Field>
          <div className="sm:col-span-2">
            <Button type="submit">Add Category</Button>
          </div>
        </form>
      </Card>
      {error ? (
        <SectionErrorCard title="Unable to load categories" message={error} onRetry={() => void loadData()} />
      ) : categories.length === 0 ? (
        <EmptyState title="No categories" description="Add a catering category above." />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {categories.map((c) => (
            <Card key={c.id} className="flex flex-wrap items-center justify-between gap-2 p-4">
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-ink-950">{c.name}</p>
                  <Badge>{c.isActive ? "Active" : "Inactive"}</Badge>
                </div>
                <p className="text-xs text-ink-500">{c.description}</p>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" onClick={() => handleToggleActive(c)}>
                  {c.isActive ? "Deactivate" : "Activate"}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => handleDelete(c.id)}>Delete</Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function AdminPackagesSection() {
  const [packages, setPackages] = useState<CateringPackage[]>([]);
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async (q = "") => {
    setLoading(true);
    setError(null);
    try {
      const data = await caterproApi.getAllPackagesAdmin({ search: q || undefined });
      setPackages(Array.isArray(data?.items) ? data.items : []);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Could not load packages.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  async function toggleVisibility(pkg: CateringPackage) {
    try {
      await caterproApi.updatePackage(pkg.id, { isAvailable: !pkg.isAvailable });
      toast.success("Package visibility updated.");
      await loadData(search);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not update package.");
    }
  }

  async function handleDelete(pkg: CateringPackage) {
    if (!window.confirm(`Delete or archive "${pkg.name}"?`)) return;
    try {
      await caterproApi.deletePackage(pkg.id);
      toast.success("Package removed/archived.");
      await loadData(search);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not delete package.");
    }
  }

  if (loading) return <div className="flex justify-center py-16"><Spinner /></div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight text-ink-950">Manage platform packages</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void loadData(search);
          }}
          className="flex gap-2"
        >
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search packages..." />
          <Button type="submit" size="sm">Search</Button>
        </form>
      </div>
      {error ? (
        <SectionErrorCard title="Unable to load packages" message={error} onRetry={() => void loadData(search)} />
      ) : packages.length === 0 ? (
        <EmptyState title="No packages found" description="Try clearing the search query or wait for managers to publish packages." />
      ) : (
        <div className="space-y-3">
          {packages.map((p) => (
            <Card key={p.id} className="p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-ink-950">{p.name}</p>
                  <p className="text-xs text-ink-500">
                    {currency.format(p.pricePerPerson)}/person · Min {p.minimumGuests} guests · {p.category} · {p.menuItems.length} menu items
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge>{p.isAvailable ? "Visible" : "Hidden"}</Badge>
                  <Button size="sm" variant="ghost" onClick={() => setExpandedId(expandedId === p.id ? null : p.id)}>
                    {expandedId === p.id ? "Hide menu" : "View details"}
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => toggleVisibility(p)}>
                    {p.isAvailable ? "Hide" : "Publish"}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => handleDelete(p)}>
                    Delete
                  </Button>
                </div>
              </div>
              {expandedId === p.id ? (
                <div className="mt-3 border-t border-ink-100 pt-3 text-xs text-ink-600 space-y-2">
                  <p>{p.description}</p>
                  {p.manager ? (
                    <p><strong>Partner:</strong> {p.manager.businessName || p.manager.name}</p>
                  ) : null}
                  {p.menuItems.length > 0 ? (
                    <div>
                      <p className="font-semibold text-ink-800">Included menu items:</p>
                      <ul className="mt-1 list-disc pl-5">
                        {p.menuItems.map((m) => (
                          <li key={m.id}>{m.name}{m.category ? ` (${m.category})` : ""}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function AdminBookingsSection() {
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [customerSearch, setCustomerSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async (q = "", status = "", paymentStatus = "") => {
    setLoading(true);
    setError(null);
    try {
      const sp = new URLSearchParams();
      if (q.trim()) sp.set("customerName", q.trim());
      if (status) sp.set("status", status);
      if (paymentStatus) sp.set("paymentStatus", paymentStatus);
      sp.set("limit", "100");
      const data = await caterproApi.getBookings(sp.toString());
      setBookings(Array.isArray(data) ? data : []);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Could not load bookings.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  if (loading) return <div className="flex justify-center py-16"><Spinner /></div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight text-ink-950">All platform bookings</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void loadData(customerSearch, statusFilter, paymentFilter);
          }}
          className="flex flex-wrap items-center gap-2"
        >
          <select
            aria-label="Filter by booking status"
            value={statusFilter}
            onChange={(e) => {
              const next = e.target.value;
              setStatusFilter(next);
              void loadData(customerSearch, next, paymentFilter);
            }}
            className="h-10 rounded-lg border border-ink-200 bg-white px-2 text-xs"
          >
            <option value="">All statuses</option>
            <option value="Pending">Pending</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Preparation">Preparation</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
            <option value="Rejected">Rejected</option>
            <option value="Cancelled">Cancelled</option>
          </select>
          <select
            aria-label="Filter by payment status"
            value={paymentFilter}
            onChange={(e) => {
              const next = e.target.value;
              setPaymentFilter(next);
              void loadData(customerSearch, statusFilter, next);
            }}
            className="h-10 rounded-lg border border-ink-200 bg-white px-2 text-xs"
          >
            <option value="">All payment statuses</option>
            <option value="Unpaid">Unpaid</option>
            <option value="Pending">Pending</option>
            <option value="Paid">Paid</option>
            <option value="Failed">Failed</option>
            <option value="Refunded">Refunded</option>
          </select>
          <Input
            value={customerSearch}
            onChange={(e) => setCustomerSearch(e.target.value)}
            placeholder="Search customer name..."
          />
          <Button type="submit" size="sm">Filter</Button>
        </form>
      </div>
      {error ? (
        <SectionErrorCard
          title="Unable to load bookings"
          message={error}
          onRetry={() => void loadData(customerSearch, statusFilter, paymentFilter)}
        />
      ) : bookings.length === 0 ? (
        <EmptyState title="No bookings" description="Platform bookings matching your filters will appear here." />
      ) : (
        <div className="space-y-3">
          {bookings.map((b) => (
            <Card key={b.id} className="p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-ink-950">{b.packageName} — {b.customerName}</p>
                  <p className="text-xs text-ink-500">
                    {new Date(b.eventDate).toLocaleDateString()} · {b.guestCount} guests · {currency.format(b.totalAmount)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge>{b.status}</Badge>
                  <Badge>{b.paymentStatus}</Badge>
                  <Button size="sm" variant="ghost" onClick={() => setExpandedId(expandedId === b.id ? null : b.id)}>
                    {expandedId === b.id ? "Hide" : "Details"}
                  </Button>
                </div>
              </div>
              {expandedId === b.id ? (
                <div className="mt-3 border-t border-ink-100 pt-2 text-xs text-ink-600 space-y-1">
                  <p><strong>Location:</strong> {b.eventLocation}</p>
                  <p><strong>Event type:</strong> {b.eventType}</p>
                  {b.specialRequirements ? <p><strong>Requirements:</strong> {b.specialRequirements}</p> : null}
                  {b.rejectionReason ? <p className="text-red-600"><strong>Rejection reason:</strong> {b.rejectionReason}</p> : null}
                </div>
              ) : null}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function AdminTransactionsSection() {
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async (status = "") => {
    setLoading(true);
    setError(null);
    try {
      const data = await caterproApi.getTransactions(status || undefined);
      setTransactions(data.items);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Could not load transactions.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  if (loading) return <div className="flex justify-center py-16"><Spinner /></div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight text-ink-950">Platform transactions</h1>
        <select
          aria-label="Filter transactions by status"
          value={statusFilter}
          onChange={(e) => {
            const next = e.target.value;
            setStatusFilter(next);
            void loadData(next);
          }}
          className="h-10 rounded-lg border border-ink-200 bg-white px-3 text-xs"
        >
          <option value="">All statuses</option>
          <option value="Paid">Paid</option>
          <option value="Pending">Pending</option>
          <option value="Failed">Failed</option>
          <option value="Refunded">Refunded</option>
        </select>
      </div>
      {error ? (
        <SectionErrorCard
          title="Unable to load transactions"
          message={error}
          onRetry={() => void loadData(statusFilter)}
        />
      ) : transactions.length === 0 ? (
        <EmptyState title="No transactions" description="Payment transactions will appear here." />
      ) : (
        <div className="space-y-2">
          {transactions.map((tx) => (
            <Card key={tx.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
              <div>
                <p className="font-semibold text-ink-950">{tx.transactionId}</p>
                <p className="text-xs text-ink-500">{tx.bookingCode} · {tx.paymentMethod} · {new Date(tx.createdAt).toLocaleString()}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold">{currency.format(tx.amount)}</span>
                <Badge>{tx.status}</Badge>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function AdminMessagesSection() {
  const [messages, setMessages] = useState<ContactMessageRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await caterproApi.getContactMessages();
      setMessages(Array.isArray(data) ? data : []);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Could not load messages.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  if (loading) return <div className="flex justify-center py-16"><Spinner /></div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight text-ink-950">Contact messages</h1>
      {error ? (
        <SectionErrorCard title="Unable to load messages" message={error} onRetry={() => void loadData()} />
      ) : messages.length === 0 ? (
        <EmptyState title="No contact messages" description="Submitted contact inquiries will appear here." />
      ) : (
        <div className="space-y-3">
          {messages.map((m) => (
            <Card key={m.id} className="p-4 text-sm">
              <div className="flex items-center justify-between">
                <p className="font-semibold text-ink-950">{m.subject}</p>
                <span className="text-xs text-ink-500">{new Date(m.createdAt).toLocaleDateString()}</span>
              </div>
              <p className="mt-1 text-xs text-ink-500">From: {m.name} ({m.email})</p>
              <p className="mt-2 text-ink-700">{m.message}</p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function ChangePasswordSection() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  async function handleChangePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormErrors({});

    const parsed = changePasswordSchema.safeParse({
      currentPassword,
      newPassword,
      confirmPassword,
    });
    if (!parsed.success) {
      setFormErrors(toFieldErrors(parsed.error));
      return;
    }

    setSaving(true);
    try {
      await caterproApi.changePassword({
        currentPassword: parsed.data.currentPassword,
        newPassword: parsed.data.newPassword,
      });
      toast.success("Password changed successfully.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not change password.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="max-w-lg p-6">
      <h1 className="text-xl font-semibold text-ink-950">Change password</h1>
      <form onSubmit={handleChangePassword} noValidate className="mt-5 space-y-4">
        <Field label="Current password" htmlFor="current-password" error={formErrors.currentPassword} required>
          <div className="relative">
            <Input
              id="current-password"
              type={showCurrentPassword ? "text" : "password"}
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              disabled={saving}
              invalid={Boolean(formErrors.currentPassword)}
              className="pr-11"
            />
            <button
              type="button"
              onClick={() => setShowCurrentPassword((visible) => !visible)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-500 hover:text-ink-800"
              aria-label={showCurrentPassword ? "Hide current password" : "Show current password"}
            >
              {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </Field>

        <Field
          label="New password"
          htmlFor="new-password"
          error={formErrors.newPassword}
          hint="At least 8 characters, with a letter and a number."
          required
        >
          <div className="relative">
            <Input
              id="new-password"
              type={showNewPassword ? "text" : "password"}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              disabled={saving}
              invalid={Boolean(formErrors.newPassword)}
              className="pr-11"
            />
            <button
              type="button"
              onClick={() => setShowNewPassword((visible) => !visible)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-500 hover:text-ink-800"
              aria-label={showNewPassword ? "Hide new password" : "Show new password"}
            >
              {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </Field>

        <Field label="Confirm new password" htmlFor="confirm-password" error={formErrors.confirmPassword} required>
          <div className="relative">
            <Input
              id="confirm-password"
              type={showConfirmPassword ? "text" : "password"}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={saving}
              invalid={Boolean(formErrors.confirmPassword)}
              className="pr-11"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((visible) => !visible)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-500 hover:text-ink-800"
              aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
            >
              {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </Field>

        <Button type="submit" disabled={saving}>
          {saving ? "Saving..." : "Change password"}
        </Button>
      </form>
    </Card>
  );
}
