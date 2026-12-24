"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { PackageCard } from "@/components/package-card";
import { Button, buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { getPackages, type CateringPackage, type PackageListResult } from "@/lib/packages";
import { caterproApi, type CategoryRecord } from "@/lib/caterpro-api";

interface Filters {
  search: string;
  category: string;
  minPrice: string;
  maxPrice: string;
  sort: "" | "price_asc" | "price_desc";
  page: number;
}

const initialFilters: Filters = {
  search: "",
  category: "",
  minPrice: "",
  maxPrice: "",
  sort: "",
  page: 1,
};

const unavailableMessage = "The package service is not available right now.";

function keyForFilters(filters: Filters): string {
  return [
    filters.search,
    filters.category,
    filters.minPrice,
    filters.maxPrice,
    filters.sort,
    filters.page,
  ].join("|");
}

export function PackagesBrowser() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get("category") ?? "";
  const [filters, setFilters] = useState<Filters>(() => ({
    ...initialFilters,
    category: initialCategory,
  }));
  const [results, setResults] = useState<Record<string, PackageListResult>>({});
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [categoryOptions, setCategoryOptions] = useState<CategoryRecord[]>([]);

  const filterKey = keyForFilters(filters);
  const result = results[filterKey];
  const loading = !result;
  const error = errors[filterKey] ?? null;
  const items = result?.items ?? [];
  const total = result?.total ?? 0;
  const limit = result?.limit ?? 9;

  useEffect(() => {
    let active = true;
    caterproApi
      .getActiveCategories()
      .then((categories) => {
        if (active) setCategoryOptions(categories);
      })
      .catch(() => {
        if (active) setCategoryOptions([]);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    getPackages({
      search: filters.search,
      category: filters.category,
      minPrice: filters.minPrice,
      maxPrice: filters.maxPrice,
      sort: filters.sort || undefined,
      page: filters.page,
      limit: 9,
    })
      .then((nextResult) => {
        if (!active) return;
        setResults((current) => ({ ...current, [filterKey]: nextResult }));
        setErrors((current) => ({
          ...current,
          [filterKey]: nextResult.unavailable || nextResult.error ? unavailableMessage : null,
        }));
      })
      .catch(() => {
        if (!active) return;
        setResults((current) => ({
          ...current,
          [filterKey]: {
            items: [],
            total: 0,
            page: filters.page,
            limit: 9,
            unavailable: true,
            error: unavailableMessage,
          },
        }));
        setErrors((current) => ({ ...current, [filterKey]: unavailableMessage }));
      });

    return () => {
      active = false;
    };
  }, [filterKey, filters]);

  function update(next: Partial<Filters>) {
    setFilters((current) => ({ ...current, ...next, page: next.page ?? 1 }));
  }

  const totalPages = Math.max(1, Math.ceil(total / limit));
  const hasFilters = Boolean(
    filters.search || filters.category || filters.minPrice || filters.maxPrice || filters.sort
  );

  return (
    <div>
      <div className="surface-card mb-10 p-5 sm:p-6">
        <div className="mb-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-ink-900">
            <SlidersHorizontal className="h-4 w-4 text-brand-600" aria-hidden="true" />
            Find your package
          </div>
          {hasFilters ? (
            <Button variant="ghost" size="sm" onClick={() => setFilters(initialFilters)}>
              <X className="h-4 w-4" aria-hidden="true" />
              Clear filters
            </Button>
          ) : null}
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
          <Field label="Search by name" htmlFor="package-search" className="lg:col-span-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
              <Input
                id="package-search"
                value={filters.search}
                onChange={(event) => update({ search: event.target.value })}
                placeholder="e.g. Wedding Feast"
                className="pl-9"
              />
            </div>
          </Field>
          <Field label="Category" htmlFor="package-category">
            <Select
              id="package-category"
              value={filters.category}
              onChange={(event) => update({ category: event.target.value })}
            >
              <option value="">All categories</option>
              {categoryOptions.map((category) => (
                <option key={category.id} value={category.slug || category.name}>{category.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Min price" htmlFor="package-min-price">
            <Input
              id="package-min-price"
              type="number"
              min="0"
              inputMode="numeric"
              value={filters.minPrice}
              onChange={(event) => update({ minPrice: event.target.value })}
              placeholder="BDT"
            />
          </Field>
          <Field label="Max price" htmlFor="package-max-price">
            <Input
              id="package-max-price"
              type="number"
              min="0"
              inputMode="numeric"
              value={filters.maxPrice}
              onChange={(event) => update({ maxPrice: event.target.value })}
              placeholder="BDT"
            />
          </Field>
          <Field label="Sort by" htmlFor="package-sort" className="md:col-span-2 lg:col-span-1">
            <Select
              id="package-sort"
              value={filters.sort}
              onChange={(event) => update({ sort: event.target.value as Filters["sort"] })}
            >
              <option value="">Recommended</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
            </Select>
          </Field>
        </div>
      </div>

      <div className="mb-6 flex items-center justify-between gap-4">
        <p className="text-sm text-ink-600" aria-live="polite">
          {loading ? "Loading packages..." : `${total} ${total === 1 ? "package" : "packages"} available`}
        </p>
      </div>

      {loading ? (
        <div className="flex min-h-72 items-center justify-center rounded-2xl border border-ink-100 bg-white">
          <Spinner label="Loading catering packages" className="text-brand-700" />
        </div>
      ) : error ? (
        <EmptyState
          title="Packages are not published yet"
          description={error + " If you are a catering manager, published packages will show up here."}
        />
      ) : items.length === 0 ? (
        <EmptyState
          title="No packages match your filters"
          description="Try clearing the filters or exploring another category."
          action={<Button variant="secondary" onClick={() => setFilters(initialFilters)}>Clear all filters</Button>}
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item: CateringPackage) => <PackageCard key={item.id} item={item} />)}
        </div>
      )}

      {!loading && totalPages > 1 ? (
        <nav className="mt-10 flex flex-wrap items-center justify-center gap-2" aria-label="Package pagination">
          <Button
            variant="secondary"
            size="sm"
            disabled={filters.page <= 1}
            onClick={() => update({ page: filters.page - 1 })}
          >
            Previous
          </Button>
          <span className="px-3 text-sm text-ink-600">
            Page {filters.page} of {totalPages}
          </span>
          <Button
            variant="secondary"
            size="sm"
            disabled={filters.page >= totalPages}
            onClick={() => update({ page: filters.page + 1 })}
          >
            Next
          </Button>
        </nav>
      ) : null}

      <div className="mt-12 text-center">
        <span className={buttonStyles({ variant: "ghost", size: "sm", className: "text-ink-500" })}>
          Search, filtering, sorting, and pagination are served by the backend API.
        </span>
      </div>
    </div>
  );
}
