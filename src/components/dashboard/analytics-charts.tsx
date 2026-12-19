"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card } from "@/components/ui/card";

const CHART_COLORS = ["#0f766e", "#f59e0b", "#2563eb", "#10b981", "#ef4444", "#64748b"];

interface StatusItem {
  status: string;
  count: number;
}

interface MonthlyRevenueItem {
  month: string;
  amount: number;
  transactions?: number;
}

interface PopularPackageItem {
  name: string;
  bookings?: number;
  totalBookings?: number;
  count?: number;
}

function ChartEmptyState({ message }: { message: string }) {
  return (
    <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-ink-200 bg-ink-50/50 px-4 text-center text-sm text-ink-500">
      {message}
    </div>
  );
}

export function StatusDistributionChart({ data }: { data: unknown }) {
  const items: StatusItem[] = Array.isArray(data)
    ? data
        .filter((d): d is StatusItem => Boolean(d && typeof d === "object" && "status" in d && "count" in d))
        .map((d) => ({ status: String(d.status), count: Number(d.count) || 0 }))
        .filter((d) => d.count > 0)
    : [];

  return (
    <Card className="p-6">
      <h2 className="text-base font-semibold text-ink-950">Booking Status Distribution</h2>
      <p className="mt-1 text-xs text-ink-500">Breakdown of bookings by current status</p>
      <div className="mt-4 h-56 w-full">
        {items.length === 0 ? (
          <ChartEmptyState message="No booking status data available yet." />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={items}
                dataKey="count"
                nameKey="status"
                cx="50%"
                cy="50%"
                innerRadius={45}
                outerRadius={78}
                paddingAngle={3}
              >
                {items.map((entry, idx) => (
                  <Cell key={entry.status} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  );
}

export function MonthlyRevenueChart({ data }: { data: unknown }) {
  const items: MonthlyRevenueItem[] = Array.isArray(data)
    ? data
        .filter((d): d is MonthlyRevenueItem => Boolean(d && typeof d === "object" && "month" in d))
        .map((d) => ({
          month: String(d.month),
          amount: Number(d.amount) || 0,
        }))
    : [];

  return (
    <Card className="p-6">
      <h2 className="text-base font-semibold text-ink-950">Monthly Revenue</h2>
      <p className="mt-1 text-xs text-ink-500">Paid revenue trend by month (BDT)</p>
      <div className="mt-4 h-56 w-full">
        {items.length === 0 ? (
          <ChartEmptyState message="No monthly revenue data available yet." />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={items} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Area
                type="monotone"
                dataKey="amount"
                stroke="#0f766e"
                fill="#0f766e"
                fillOpacity={0.18}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  );
}

export function PopularPackagesChart({ data }: { data: unknown }) {
  const items = Array.isArray(data)
    ? data
        .filter((d): d is PopularPackageItem => Boolean(d && typeof d === "object" && "name" in d))
        .map((d) => ({
          name: String(d.name).slice(0, 18),
          bookings: Number(d.bookings ?? d.totalBookings ?? d.count ?? 0) || 0,
        }))
        .filter((d) => d.bookings > 0)
    : [];

  return (
    <Card className="p-6">
      <h2 className="text-base font-semibold text-ink-950">Most Popular Packages</h2>
      <p className="mt-1 text-xs text-ink-500">Top catering packages by booking count</p>
      <div className="mt-4 h-56 w-full">
        {items.length === 0 ? (
          <ChartEmptyState message="No package popularity data available yet." />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={items} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="bookings" fill="#0f766e" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  );
}
