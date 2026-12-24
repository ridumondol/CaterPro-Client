"use client";

import { useCallback, useEffect, useState } from "react";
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

function AdminOverviewSection() {
  const [stats, setStats] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    caterproApi
      .getAdminAnalytics()
      .then((data) => {
        if (active) setStats(data);
      })
      .catch((err) => {
        if (active) toast.error(err instanceof ApiError ? err.message : "Could not load admin analytics.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Spinner />
      </div>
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
      {/* Display additional info below the form */}
      {createdAt && (
        <p className="mt-4 text-sm text-ink-500">
          Account created: {new Date(createdAt).toLocaleDateString()}
        </p>
      )}
      {role && (
        <p className="mt-2 inline-block bg-brand-100 text-brand-600 text-xs font-medium px-2.5 py-0.5 rounded">
          {role}
        </p>
      )}
    </Card>
  );
}

function AdminManagersSection() {
  const [managers, setManagers] = useState<AdminUserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [creating, setCreating] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await caterproApi.getAdminUsers({ role: "manager" });
      setManagers(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not load managers.");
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

      {managers.length === 0 ? (
        <EmptyState title="No catering managers" description="Create a manager account above." />
      ) : (
        <div className="space-y-3">
          {managers.map((m) => (
            <Card key={m.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
              <div>
                <p className="font-semibold text-ink-950">{m.name} ({m.businessProfile?.businessName || m.businessName || "No business name"})</p>
                <p className="text-xs text-ink-500">{m.email}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge>{m.isActive ? "Active" : "Inactive"}</Badge>
                <Button size="sm" variant="secondary" onClick={() => toggleStatus(m)}>
                  {m.isActive ? "Deactivate" : "Activate"}
                </Button>
              </div>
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

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await caterproApi.getAllCategoriesAdmin();
      setCategories(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not load categories.");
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
      <div className="grid gap-3 sm:grid-cols-2">
        {categories.map((c) => (
          <Card key={c.id} className="flex items-center justify-between p-4">
            <div>
              <p className="font-semibold text-ink-950">{c.name}</p>
              <p className="text-xs text-ink-500">{c.description}</p>
            </div>
            <Button size="sm" variant="ghost" onClick={() => handleDelete(c.id)}>Delete</Button>
          </Card>
        ))}
      </div>
    </div>
  );
}

function AdminPackagesSection() {
  const [packages, setPackages] = useState<CateringPackage[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await caterproApi.getAllPackagesAdmin();
      setPackages(Array.isArray(data?.items) ? data.items : []);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not load packages.");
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
      await loadData();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not update package.");
    }
  }

  if (loading) return <div className="flex justify-center py-16"><Spinner /></div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight text-ink-950">Manage platform packages</h1>
      <div className="space-y-3">
        {packages.map((p) => (
          <Card key={p.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
            <div>
              <p className="font-semibold text-ink-950">{p.name}</p>
              <p className="text-xs text-ink-500">{currency.format(p.pricePerPerson)}/person · {p.category}</p>
            </div>
            <div className="flex items-center gap-2">
              <Badge>{p.isAvailable ? "Visible" : "Hidden"}</Badge>
              <Button size="sm" variant="secondary" onClick={() => toggleVisibility(p)}>
                {p.isAvailable ? "Hide" : "Publish"}
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

function AdminBookingsSection() {
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    caterproApi
      .getBookings()
      .then((data) => {
        if (active) setBookings(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        if (active) toast.error(err instanceof ApiError ? err.message : "Could not load bookings.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <div className="flex justify-center py-16"><Spinner /></div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight text-ink-950">All platform bookings</h1>
      {bookings.length === 0 ? (
        <EmptyState title="No bookings" description="Platform bookings will appear here." />
      ) : (
        <div className="space-y-3">
          {bookings.map((b) => (
            <Card key={b.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
              <div>
                <p className="font-semibold text-ink-950">{b.packageName} — {b.customerName}</p>
                <p className="text-xs text-ink-500">{new Date(b.eventDate).toLocaleDateString()} · {currency.format(b.totalAmount)}</p>
              </div>
              <div className="flex gap-2">
                <Badge>{b.status}</Badge>
                <Badge>{b.paymentStatus}</Badge>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function AdminTransactionsSection() {
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    caterproApi
      .getTransactions()
      .then((data) => {
        if (active) setTransactions(data.items);
      })
      .catch((err) => {
        if (active) toast.error(err instanceof ApiError ? err.message : "Could not load transactions.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <div className="flex justify-center py-16"><Spinner /></div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight text-ink-950">Platform transactions</h1>
      {transactions.length === 0 ? (
        <EmptyState title="No transactions" description="Payment transactions will appear here." />
      ) : (
        <div className="space-y-2">
          {transactions.map((tx) => (
            <Card key={tx.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
              <div>
                <p className="font-semibold text-ink-950">{tx.transactionId}</p>
                <p className="text-xs text-ink-500">{tx.bookingCode} · {new Date(tx.createdAt).toLocaleString()}</p>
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

  useEffect(() => {
    let active = true;
    caterproApi
      .getContactMessages()
      .then((data) => {
        if (active) setMessages(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        if (active) toast.error(err instanceof ApiError ? err.message : "Could not load messages.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <div className="flex justify-center py-16"><Spinner /></div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight text-ink-950">Contact messages</h1>
      {messages.length === 0 ? (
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
  const [loading, setLoading] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Handle password visibility toggle
  const toggleCurrentPasswordVisibility = () => setShowCurrentPassword(!showCurrentPassword);
  const toggleNewPasswordVisibility = () => setShowNewPassword(!showNewPassword);

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setFormErrors({});

    // Validate current password (non-empty)
    if (!currentPassword.trim()) {
      setFormErrors((prev) => ({ ...prev, currentPassword: "Current password is required" }));
      return;
    }

    // Validate new password minimum length and case requirements
    if (!newPassword.trim()) {
      setFormErrors((prev) => ({ ...prev, newPassword: "New password is required" }));
      return;
    }

    if (newPassword.length < 6) {
      setFormErrors((prev) => ({ ...prev, newPassword: "New password must be at least 6 characters" }));
      return;
    }

    if (!/[a-z]/.test(newPassword)) {
      setFormErrors((prev) => ({ ...prev, newPassword: "New password must contain at least one lowercase letter" }));
      return;
    }

    if (!/[A-Z]/.test(newPassword)) {
      setFormErrors((prev) => ({ ...prev, newPassword: "New password must contain at least one uppercase letter" }));
      return;
    }

    // Validate confirm password
    if (newPassword !== confirmPassword) {
      setFormErrors((prev) => ({ ...prev, confirmPassword: "Passwords do not match" }));
      return;
    }

    setLoading(true);
    try {
      await caterproApi.changePassword({
        currentPassword: currentPassword.trim(),
        newPassword: newPassword.trim(),
      });
      toast.success("Password changed successfully.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not change password.");
    } finally {
      setLoading(false);
    }
  }

  if (loading) return <div className="flex justify-center py-16"><Spinner /></div>;

  return (
    <Card className="max-w-lg p-6">
      <h1 className="text-xl font-semibold text-ink-950">Change password</h1>
      <form onSubmit={handleChangePassword} className="mt-5 space-y-4">
        <Field label="Current password" htmlFor="current-password">
          <Input
            id="current-password"
            type={showCurrentPassword ? "text" : "password"}
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
          {formErrors.currentPassword && (
            <p id="current-password-error" role="alert" className="text-sm text-red-600 mt-1">
              {formErrors.currentPassword}
            </p>
          )}
        </Field>

        <Field label="New password" htmlFor="new-password">
          <Input
            id="new-password"
            type={showNewPassword ? "text" : "password"}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
          {formErrors.newPassword && (
            <p id="new-password-error" role="alert" className="text-sm text-red-600 mt-1">
              {formErrors.newPassword}
            </p>
          )}
        </Field>

        <Field label="Confirm new password" htmlFor="confirm-password">
          <Input
            id="confirm-password"
            type={showNewPassword ? "text" : "password"}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
          {formErrors.confirmPassword && (
            <p id="confirm-password-error" role="alert" className="text-sm text-red-600 mt-1">
              {formErrors.confirmPassword}
            </p>
          )}
        </Field>

        <div className="flex items-center justify-between">
          <div className="flex gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={toggleCurrentPasswordVisibility}
              className="h-4 w-4 p-0 rounded-md transition-colors"
              aria-label="Toggle current password visibility"
            >
              {showCurrentPassword ? (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-4 w-4 text-brand-600"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path d="M13.586 7.586a1 1 0 0 1 1.414 0l3a3a3 0 0 1 0 4.242l-3 3a1 1 0 0 1-1.414-1.414L19.172 13H7a1 1 0 0 1-1-1v-4.172l5.954-5.954a1 1 0 0 1 0 1.414zM7 17a1 1 0 0 1-1-1v-1.172l5.954-5.954A6.002 6.002 0 0 0 13 6.091l-1.088-.458a1 1 0 0 1-.707-1.707l-5.48 5.48a1 1 0 0 1-1.414 0L2 15a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1h4.172l-5.954-5.954A6.002 6.002 0 0 0 7 17z" />
                </svg>
              ) : (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-4 w-4 text-brand-600"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path d="M13.586 7.586a1 1 0 0 1 1.414 0l3a3a3 0 0 1 0 4.242l-3 3a1 1 0 0 1-1.414-1.414L19.172 13H7a1 1 0 0 1-1-1v-4.172l5.954-5.954a1 1 0 0 1 0 1.414zM7 17a1 1 0 0 1-1-1v-1.172l5.954-5.954A6.002 6.002 0 0 0 13 6.091l-1.088-.458a1 1 0 0 1-.707-1.707l-5.48 5.48a1 1 0 0 1-1.414 0L2 15a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1h4.172l-5.954-5.954A6.002 6.002 0 0 0 7 17z" />
                </svg>
              )}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={toggleNewPasswordVisibility}
              className="h-4 w-4 p-0 rounded-md transition-colors"
              aria-label="Toggle new password visibility"
            >
              {showNewPassword ? (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-4 w-4 text-brand-600"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path d="M13.586 7.586a1 1 0 0 1 1.414 0l3a3a3 0 0 1 0 4.242l-3 3a1 1 0 0 1-1.414-1.414L19.172 13H7a1 1 0 0 1-1-1v-4.172l5.954-5.954a1 1 0 0 1 0 1.414zM7 17a1 1 0 0 1-1-1v-1.172l5.954-5.954A6.002 6.002 0 0 0 13 6.091l-1.088-.458a1 1 0 0 1-.707-1.707l-5.48 5.48a1 1 0 0 1-1.414 0L2 15a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1h4.172l-5.954-5.954A6.002 6.002 0 0 0 7 17z" />
                </svg>
              ) : (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-4 w-4 text-brand-600"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path d="M13.586 7.586a1 1 0 0 1 1.414 0l3a3a3 0 0 1 0 4.242l-3 3a1 1 0 0 1-1.414-1.414L19.172 13H7a1 1 0 0 1-1-1v-4.172l5.954-5.954a1 1 0 0 1 0 1.414zM7 17a1 1 0 0 1-1-1v-1.172l5.954-5.954A6.002 6.002 0 0 0 13 6.091l-1.088-.458a1 1 0 0 1-.707-1.707l-5.48 5.48a1 1 0 0 1-1.414 0L2 15a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1h4.172l-5.954-5.954A6.002 6.002 0 0 0 7 17z" />
                </svg>
              )}
            </Button>
          </div>
          <Button type="submit" disabled={loading}>{"Saving..."}</Button>
        </div>
      </form>
    </Card>
  );
}

