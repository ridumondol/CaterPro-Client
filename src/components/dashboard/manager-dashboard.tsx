"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import {
  ApiError,
  caterproApi,
  type BookingRecord,
  type CategoryRecord,
  type TransactionRecord,
} from "@/lib/caterpro-api";
import type { CateringPackage } from "@/lib/packages";
import { MonthlyRevenueChart, PopularPackagesChart, StatusDistributionChart } from "@/components/dashboard/analytics-charts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";

const currency = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  maximumFractionDigits: 0,
});

export function ManagerDashboardView({ section }: { section: string }) {
  if (section === "packages") return <ManagerPackagesSection />;
  if (section === "bookings") return <ManagerBookingsSection />;
  if (section === "events") return <ManagerEventsSection />;
  if (section === "payments") return <ManagerPaymentsSection />;
  if (section === "profile") return <ManagerProfileSection />;
  return <ManagerOverviewSection />;
}

function ManagerOverviewSection() {
  const [stats, setStats] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await caterproApi.getManagerAnalytics();
      setStats(data);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Could not load analytics.";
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
      <Card className="flex flex-col items-start gap-3 border-red-200 bg-red-50/70 p-6 text-sm text-red-900">
        <div>
          <p className="font-semibold">Unable to load manager analytics</p>
          <p className="mt-1 text-xs text-red-700">{error}</p>
        </div>
        <Button size="sm" variant="secondary" onClick={() => void loadOverview()}>
          Retry
        </Button>
      </Card>
    );
  }

  const metrics = [
    { label: "Total Packages", value: String(stats?.totalPackages ?? 0) },
    { label: "Booking Requests", value: String(stats?.totalBookingRequests ?? 0) },
    { label: "Confirmed Bookings", value: String(stats?.confirmedBookings ?? 0) },
    { label: "Completed Events", value: String(stats?.completedEvents ?? 0) },
    { label: "Total Revenue Received", value: currency.format(Number(stats?.totalRevenueReceived ?? 0)) },
    { label: "Awaiting Payment", value: String(stats?.awaitingPayment ?? 0) },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink-950">Catering manager overview</h1>
        <p className="mt-1 text-sm text-ink-600">Monitor packages, incoming requests, events, and revenue.</p>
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

interface MenuDraft {
  name: string;
  description: string;
  category: string;
  image: string;
}

function ManagerPackagesSection() {
  const [packages, setPackages] = useState<CateringPackage[]>([]);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [pricePerPerson, setPricePerPerson] = useState("500");
  const [minimumGuests, setMinimumGuests] = useState("50");
  const [image, setImage] = useState("");
  const [additionalInformation, setAdditionalInformation] = useState("");
  const [menuItems, setMenuItems] = useState<MenuDraft[]>([
    { name: "", description: "", category: "Main Course", image: "" },
  ]);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [pkgs, cats] = await Promise.all([
        caterproApi.getMyPackages(),
        caterproApi.getActiveCategories(),
      ]);
      setPackages(Array.isArray(pkgs) ? pkgs : []);
      setCategories(Array.isArray(cats) ? cats : []);
      if (cats.length > 0) setCategoryId((prev) => prev || cats[0].id);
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

  function startCreate() {
    setEditingId(null);
    setName("");
    setDescription("");
    setPricePerPerson("500");
    setMinimumGuests("50");
    setImage("");
    setAdditionalInformation("");
    setMenuItems([{ name: "", description: "", category: "Main Course", image: "" }]);
    setShowForm(true);
  }

  function startEdit(pkg: CateringPackage) {
    setEditingId(pkg.id);
    setName(pkg.name);
    setDescription(pkg.description);
    const matchedCategory = categories.find(
      (c) => c.id === pkg.categoryId || c.name.toLowerCase() === pkg.category.toLowerCase(),
    );
    setCategoryId(pkg.categoryId || matchedCategory?.id || categories[0]?.id || "");
    setPricePerPerson(String(pkg.pricePerPerson));
    setMinimumGuests(String(pkg.minimumGuests));
    setImage(pkg.image || "");
    setAdditionalInformation(pkg.additionalInformation || "");
    setMenuItems(
      pkg.menuItems.length > 0
        ? pkg.menuItems.map((m) => ({
            name: m.name,
            description: m.description,
            category: m.category || "Main Course",
            image: m.image || "",
          }))
        : [{ name: "", description: "", category: "Main Course", image: "" }],
    );
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const validMenus = menuItems.filter((m) => m.name.trim());
    if (!name.trim() || !description.trim() || validMenus.length === 0) {
      toast.error("Package name, description, and at least one menu item are required.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim(),
        categoryId,
        pricePerPerson: Number(pricePerPerson),
        minimumGuests: Number(minimumGuests),
        image: image.trim() || undefined,
        additionalInformation: additionalInformation.trim() || undefined,
        menuItems: validMenus.map((m) => ({
          name: m.name.trim(),
          description: m.description.trim() || m.name.trim(),
          category: m.category.trim() || "Main Course",
          image: m.image.trim() || undefined,
        })),
      };
      if (editingId) {
        await caterproApi.updatePackage(editingId, payload);
        toast.success("Package updated.");
      } else {
        await caterproApi.createPackage(payload);
        toast.success("Package created.");
      }
      setShowForm(false);
      await loadData();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not save package.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm("Delete or archive this package?")) return;
    try {
      await caterproApi.deletePackage(id);
      toast.success("Package removed/archived.");
      await loadData();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not delete package.");
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink-950">Manage catering packages</h1>
          <p className="mt-1 text-sm text-ink-600">Create and update packages with embedded menu items.</p>
        </div>
        <Button onClick={startCreate}>
          <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
          New Package
        </Button>
      </div>

      {showForm ? (
        <Card className="p-6">
          <h2 className="text-lg font-semibold text-ink-950">{editingId ? "Edit package" : "Create package"}</h2>
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Package name" htmlFor="pkg-name" required>
                <Input id="pkg-name" value={name} onChange={(e) => setName(e.target.value)} />
              </Field>
              <Field label="Category" htmlFor="pkg-cat" required>
                <select
                  id="pkg-cat"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="h-10 w-full rounded-xl border border-ink-200 bg-white px-3 text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Description" htmlFor="pkg-desc" required>
              <Textarea id="pkg-desc" value={description} onChange={(e) => setDescription(e.target.value)} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Price per person (BDT)" htmlFor="pkg-price" required>
                <Input id="pkg-price" type="number" min={1} value={pricePerPerson} onChange={(e) => setPricePerPerson(e.target.value)} />
              </Field>
              <Field label="Minimum guests" htmlFor="pkg-min" required>
                <Input id="pkg-min" type="number" min={1} value={minimumGuests} onChange={(e) => setMinimumGuests(e.target.value)} />
              </Field>
              <Field label="Image URL" htmlFor="pkg-img">
                <Input id="pkg-img" value={image} onChange={(e) => setImage(e.target.value)} placeholder="https://..." />
              </Field>
            </div>
            <Field label="Additional information" htmlFor="pkg-extra">
              <Textarea
                id="pkg-extra"
                rows={2}
                value={additionalInformation}
                onChange={(e) => setAdditionalInformation(e.target.value)}
                placeholder="Setup notes, staff inclusion, serving hours..."
              />
            </Field>

            <div className="space-y-3 rounded-2xl border border-ink-100 bg-ink-50/50 p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-ink-950">Embedded Menu Items</p>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    setMenuItems((prev) => [...prev, { name: "", description: "", category: "Main Course", image: "" }])
                  }
                >
                  Add Menu Item
                </Button>
              </div>
              {menuItems.map((m, idx) => (
                <div key={idx} className="grid gap-2 rounded-xl bg-white p-3 sm:grid-cols-4 border border-ink-100">
                  <Input
                    placeholder="Item name"
                    value={m.name}
                    onChange={(e) =>
                      setMenuItems((prev) => prev.map((it, i) => (i === idx ? { ...it, name: e.target.value } : it)))
                    }
                  />
                  <Input
                    placeholder="Food category"
                    value={m.category}
                    onChange={(e) =>
                      setMenuItems((prev) => prev.map((it, i) => (i === idx ? { ...it, category: e.target.value } : it)))
                    }
                  />
                  <Input
                    placeholder="Short description"
                    value={m.description}
                    onChange={(e) =>
                      setMenuItems((prev) => prev.map((it, i) => (i === idx ? { ...it, description: e.target.value } : it)))
                    }
                  />
                  <div className="flex items-center gap-2">
                    <Input
                      placeholder="Image URL (opt)"
                      value={m.image}
                      onChange={(e) =>
                        setMenuItems((prev) => prev.map((it, i) => (i === idx ? { ...it, image: e.target.value } : it)))
                      }
                    />
                    {menuItems.length > 1 ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setMenuItems((prev) => prev.filter((_, i) => i !== idx))}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" aria-hidden="true" />
                      </Button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save Package"}</Button>
              <Button type="button" variant="ghost" onClick={() => setShowForm(false)}>Cancel</Button>
            </div>
          </form>
        </Card>
      ) : null}

      {error ? (
        <Card className="flex flex-col items-start gap-3 border-red-200 bg-red-50/70 p-6 text-sm text-red-900">
          <div>
            <p className="font-semibold">Unable to load packages</p>
            <p className="mt-1 text-xs text-red-700">{error}</p>
          </div>
          <Button size="sm" variant="secondary" onClick={() => void loadData()}>
            Retry
          </Button>
        </Card>
      ) : packages.length === 0 ? (
        <EmptyState title="No packages created yet" description="Create your first catering package with embedded menu items." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {packages.map((pkg) => (
            <Card key={pkg.id} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-ink-950">{pkg.name}</h3>
                  <p className="mt-1 text-xs text-ink-500">
                    {currency.format(pkg.pricePerPerson)}/person · Min {pkg.minimumGuests} guests · {pkg.menuItems.length} menu items
                  </p>
                </div>
                <Badge>{pkg.isAvailable ? "Published" : "Hidden"}</Badge>
              </div>
              <div className="mt-4 flex gap-2">
                <Button size="sm" variant="secondary" onClick={() => startEdit(pkg)}>Edit</Button>
                <Button size="sm" variant="ghost" onClick={() => handleDelete(pkg.id)}>Delete</Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function ManagerBookingsSection() {
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await caterproApi.getBookings();
      setBookings(Array.isArray(data) ? data : []);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Could not load booking requests.";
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

  async function handleAccept(id: string) {
    try {
      await caterproApi.acceptBooking(id);
      toast.success("Booking accepted and confirmed.");
      await loadData();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not accept booking.");
    }
  }

  async function handleRejectSubmit(e: React.FormEvent, id: string) {
    e.preventDefault();
    if (!rejectReason.trim()) {
      toast.error("Please provide a rejection reason.");
      return;
    }
    try {
      await caterproApi.rejectBooking(id, rejectReason.trim());
      toast.success("Booking rejected.");
      setRejectingId(null);
      setRejectReason("");
      await loadData();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not reject booking.");
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink-950">Booking requests</h1>
        <p className="mt-1 text-sm text-ink-600">Review incoming requests and accept or reject based on availability.</p>
      </div>
      {error ? (
        <Card className="flex flex-col items-start gap-3 border-red-200 bg-red-50/70 p-6 text-sm text-red-900">
          <div>
            <p className="font-semibold">Unable to load booking requests</p>
            <p className="mt-1 text-xs text-red-700">{error}</p>
          </div>
          <Button size="sm" variant="secondary" onClick={() => void loadData()}>
            Retry
          </Button>
        </Card>
      ) : bookings.length === 0 ? (
        <EmptyState title="No booking requests" description="Customer booking requests will appear here." />
      ) : (
        <div className="space-y-3">
          {bookings.map((b) => (
            <Card key={b.id} className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-ink-950">{b.packageName}</p>
                    <Badge>{b.status}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-ink-500">
                    Customer: {b.customerName} · {b.eventType} · {new Date(b.eventDate).toLocaleDateString()} · {b.guestCount} guests · {currency.format(b.totalAmount)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setExpandedId(expandedId === b.id ? null : b.id)}
                  >
                    {expandedId === b.id ? "Hide details" : "View details"}
                  </Button>
                  {b.status === "Pending" ? (
                    <>
                      <Button size="sm" onClick={() => handleAccept(b.id)}>Accept</Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setRejectingId(rejectingId === b.id ? null : b.id);
                          setRejectReason("");
                        }}
                      >
                        Reject
                      </Button>
                    </>
                  ) : null}
                </div>
              </div>
              {expandedId === b.id ? (
                <div className="mt-4 space-y-2 border-t border-ink-100 pt-3 text-xs text-ink-600">
                  <p><strong>Location:</strong> {b.eventLocation}</p>
                  <p><strong>Fixed package price:</strong> {currency.format(b.packagePricePerPerson)}/person</p>
                  {b.specialRequirements ? <p><strong>Special requirements:</strong> {b.specialRequirements}</p> : null}
                  {b.menuSnapshot?.length ? (
                    <div>
                      <p className="font-semibold text-ink-800">Included menu items:</p>
                      <ul className="mt-1 list-disc pl-5">
                        {b.menuSnapshot.map((m, idx) => (
                          <li key={idx}>{m.name}{m.category ? ` (${m.category})` : ""}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              ) : null}
              {rejectingId === b.id ? (
                <form onSubmit={(e) => handleRejectSubmit(e, b.id)} className="mt-4 flex flex-wrap items-center gap-2 border-t border-ink-100 pt-3">
                  <Input
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Reason for rejecting this booking request..."
                    className="flex-1"
                  />
                  <Button type="submit" size="sm">Confirm Reject</Button>
                  <Button type="button" size="sm" variant="ghost" onClick={() => setRejectingId(null)}>Cancel</Button>
                </form>
              ) : null}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function ManagerEventsSection() {
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await caterproApi.getBookings();
      setBookings(
        (Array.isArray(data) ? data : []).filter((b) =>
          ["Confirmed", "Preparation", "In Progress", "Completed"].includes(b.status),
        ),
      );
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Could not load events.";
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

  const nextStatusMap: Record<string, "Preparation" | "In Progress" | "Completed" | undefined> = {
    Confirmed: "Preparation",
    Preparation: "In Progress",
    "In Progress": "Completed",
  };

  async function handleAdvance(id: string, nextStatus: "Preparation" | "In Progress" | "Completed") {
    try {
      await caterproApi.updateBookingStatus(id, nextStatus);
      toast.success(`Event status updated to ${nextStatus}.`);
      await loadData();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not update status.");
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink-950">Confirmed events</h1>
        <p className="mt-1 text-sm text-ink-600">Progress events from Confirmed → Preparation → In Progress → Completed.</p>
      </div>
      {error ? (
        <Card className="flex flex-col items-start gap-3 border-red-200 bg-red-50/70 p-6 text-sm text-red-900">
          <div>
            <p className="font-semibold">Unable to load events</p>
            <p className="mt-1 text-xs text-red-700">{error}</p>
          </div>
          <Button size="sm" variant="secondary" onClick={() => void loadData()}>
            Retry
          </Button>
        </Card>
      ) : bookings.length === 0 ? (
        <EmptyState title="No confirmed events" description="Accepted bookings will appear here for event tracking." />
      ) : (
        <div className="space-y-3">
          {bookings.map((b) => {
            const nextStatus = nextStatusMap[b.status];
            return (
              <Card key={b.id} className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-ink-950">{b.packageName}</p>
                      <Badge>{b.status}</Badge>
                      <Badge>{b.paymentStatus}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-ink-500">
                      {b.customerName} · {b.eventLocation} · {new Date(b.eventDate).toLocaleDateString()} · {b.guestCount} guests · {currency.format(b.totalAmount)}
                    </p>
                  </div>
                  {nextStatus ? (
                    <Button size="sm" onClick={() => handleAdvance(b.id, nextStatus)}>
                      Mark {nextStatus}
                    </Button>
                  ) : null}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ManagerPaymentsSection() {
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [awaitingBookings, setAwaitingBookings] = useState<BookingRecord[]>([]);
  const [expandedTxId, setExpandedTxId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [txPage, bookings] = await Promise.all([
        caterproApi.getTransactions(),
        caterproApi.getBookings(),
      ]);
      setTransactions(txPage.items);
      setAwaitingBookings(
        (Array.isArray(bookings) ? bookings : []).filter(
          (b) => b.status === "Completed" && b.paymentStatus !== "Paid" && b.paymentStatus !== "Refunded",
        ),
      );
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

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Spinner />
      </div>
    );
  }

  const paidTotal = transactions
    .filter((tx) => tx.status === "Paid")
    .reduce((sum, tx) => sum + tx.amount, 0);
  const pendingTotal = awaitingBookings.reduce((sum, b) => sum + b.totalAmount, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink-950">Payment and revenue overview</h1>
        <p className="mt-1 text-sm text-ink-600">
          Verified customer payments. Payment status is updated only after backend gateway verification.
        </p>
      </div>
      {error ? (
        <Card className="flex flex-col items-start gap-3 border-red-200 bg-red-50/70 p-6 text-sm text-red-900">
          <div>
            <p className="font-semibold">Unable to load payment records</p>
            <p className="mt-1 text-xs text-red-700">{error}</p>
          </div>
          <Button size="sm" variant="secondary" onClick={() => void loadData()}>
            Retry
          </Button>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Card className="p-5">
              <p className="text-xs font-medium uppercase tracking-wide text-ink-500">Total Received Revenue</p>
              <p className="mt-2 text-2xl font-bold text-ink-950">{currency.format(paidTotal)}</p>
            </Card>
            <Card className="p-5">
              <p className="text-xs font-medium uppercase tracking-wide text-ink-500">Awaiting Customer Payment</p>
              <p className="mt-2 text-2xl font-bold text-ink-950">
                {currency.format(pendingTotal)} ({awaitingBookings.length} booking{awaitingBookings.length === 1 ? "" : "s"})
              </p>
            </Card>
          </div>

          {awaitingBookings.length > 0 ? (
            <div className="space-y-2">
              <h2 className="text-sm font-semibold text-ink-900">Completed events awaiting payment</h2>
              {awaitingBookings.map((b) => (
                <Card key={b.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
                  <div>
                    <p className="font-semibold text-ink-950">{b.packageName} — {b.customerName}</p>
                    <p className="text-xs text-ink-500">{new Date(b.eventDate).toLocaleDateString()} · {b.guestCount} guests</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{currency.format(b.totalAmount)}</span>
                    <Badge>{b.paymentStatus}</Badge>
                  </div>
                </Card>
              ))}
            </div>
          ) : null}

          {transactions.length === 0 ? (
            <EmptyState title="No transactions yet" description="Completed customer payments will appear here." />
          ) : (
            <div className="space-y-2">
              {transactions.map((tx) => (
                <Card key={tx.id} className="p-4 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-ink-950">{tx.transactionId}</p>
                      <p className="text-xs text-ink-500">{tx.bookingCode} · {tx.paymentMethod} · {new Date(tx.createdAt).toLocaleString()}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{currency.format(tx.amount)}</span>
                      <Badge>{tx.status}</Badge>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setExpandedTxId(expandedTxId === tx.id ? null : tx.id)}
                      >
                        {expandedTxId === tx.id ? "Hide" : "Details"}
                      </Button>
                    </div>
                  </div>
                  {expandedTxId === tx.id ? (
                    <div className="mt-3 border-t border-ink-100 pt-2 text-xs text-ink-600 space-y-1">
                      <p>Booking ID: {tx.bookingId}</p>
                      <p>Currency: {tx.currency}</p>
                      {tx.paidAt ? <p>Paid at: {new Date(tx.paidAt).toLocaleString()}</p> : null}
                      {tx.failureReason ? <p className="text-red-600">Failure reason: {tx.failureReason}</p> : null}
                    </div>
                  ) : null}
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function ManagerProfileSection() {
  const [name, setName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [businessPhone, setBusinessPhone] = useState("");
  const [businessAddress, setBusinessAddress] = useState("");
  const [businessImage, setBusinessImage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    caterproApi
      .getMe()
      .then((user) => {
        if (!active) return;
        setName(typeof user.name === "string" ? user.name : "");
        const bp = (user.businessProfile as Record<string, unknown>) || {};
        setBusinessName(typeof bp.businessName === "string" ? bp.businessName : "");
        setBusinessPhone(typeof bp.businessPhone === "string" ? bp.businessPhone : "");
        setBusinessAddress(typeof bp.businessAddress === "string" ? bp.businessAddress : "");
        setBusinessImage(typeof bp.businessImage === "string" ? bp.businessImage : "");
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
        businessProfile: {
          businessName,
          businessPhone,
          businessAddress,
          ...(businessImage ? { businessImage } : {}),
        },
      });
      toast.success("Manager profile updated.");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not update profile.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Spinner />
      </div>
    );
  }

  return (
    <Card className="max-w-xl p-6">
      <h1 className="text-xl font-semibold text-ink-950">Manager & business profile</h1>
      <form onSubmit={handleSave} className="mt-5 space-y-4">
        <Field label="Manager name" htmlFor="mgr-name" required>
          <Input id="mgr-name" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Business name" htmlFor="mgr-bname">
          <Input id="mgr-bname" value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
        </Field>
        <Field label="Business phone" htmlFor="mgr-bphone">
          <Input id="mgr-bphone" value={businessPhone} onChange={(e) => setBusinessPhone(e.target.value)} />
        </Field>
        <Field label="Business address" htmlFor="mgr-baddr">
          <Input id="mgr-baddr" value={businessAddress} onChange={(e) => setBusinessAddress(e.target.value)} />
        </Field>
        <Field label="Business image URL" htmlFor="mgr-bimage">
          <Input id="mgr-bimage" value={businessImage} onChange={(e) => setBusinessImage(e.target.value)} placeholder="https://..." />
        </Field>
        <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save changes"}</Button>
      </form>
    </Card>
  );
}
