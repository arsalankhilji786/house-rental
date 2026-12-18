"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type ChangeEvent, type FormEvent } from "react";
import { AMENITIES, CITIES, PROPERTY_TYPES } from "@/lib/constants";
import { searchHref } from "@/lib/search-url";
import type { SearchFilters as Filters } from "@/server/validation/schemas";
import { SearchResultLink } from "@/components/SearchResultLink";

export function ListerSwitch({ filters, basePath = "/" }: { filters: Filters; basePath?: string }) {
  const options = [
    { value: undefined, label: "All Listings", note: "Owners and agents" },
    { value: "owner" as const, label: "Direct Owners Only", note: "No brokers" },
  ];
  return (
    <nav className="switch" aria-label="Who is listing">
      {options.map((o) => (
        <SearchResultLink
          key={o.label}
          href={searchHref(filters, { lister: o.value }, basePath)}
          aria-current={filters.lister === o.value ? "true" : undefined}
          className={o.value ? "switch-owner" : undefined}
        >
          <strong>{o.label}</strong>
          <small>{o.note}</small>
        </SearchResultLink>
      ))}
    </nav>
  );
}

/** A plain GET form: works without JavaScript and every search has a shareable URL. */
export function SearchFilters({ filters, basePath = "/" }: { filters: Filters; basePath?: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [areaDraft, setAreaDraft] = useState(filters.area ?? "");
  const [minRentDraft, setMinRentDraft] = useState(filters.minRent?.toString() ?? "");
  const [maxRentDraft, setMaxRentDraft] = useState(filters.maxRent?.toString() ?? "");

  useEffect(() => setAreaDraft(filters.area ?? ""), [filters.area]);
  useEffect(() => setMinRentDraft(filters.minRent?.toString() ?? ""), [filters.minRent]);
  useEffect(() => setMaxRentDraft(filters.maxRent?.toString() ?? ""), [filters.maxRent]);

  function navigateToFilters(form: HTMLFormElement, includeDraftText: boolean) {
    const formData = new FormData(form);
    const value = (name: string) => {
      const field = formData.get(name);
      return typeof field === "string" ? field : "";
    };
    const cityValue = value("city");
    const bedroomValue = value("bedrooms");
    const typeValue = value("type");
    const sortValue = value("sort");
    const minRentValue = includeDraftText ? value("minRent") : "";
    const maxRentValue = includeDraftText ? value("maxRent") : "";
    const amenities = formData.getAll("amenities")
      .filter((item): item is string => typeof item === "string") as Filters["amenities"];

    const nextFilters: Filters = {
      ...filters,
      city: cityValue ? cityValue as Filters["city"] : undefined,
      area: includeDraftText ? value("area") || undefined : filters.area,
      minRent: minRentValue ? Number(minRentValue) : includeDraftText ? undefined : filters.minRent,
      maxRent: maxRentValue ? Number(maxRentValue) : includeDraftText ? undefined : filters.maxRent,
      bedrooms: bedroomValue ? Number(bedroomValue) : undefined,
      type: typeValue ? typeValue as Filters["type"] : undefined,
      amenities,
      sort: sortValue === "price_asc" || sortValue === "price_desc" ? sortValue : "newest",
      page: 1,
    };
    const href = `${searchHref(nextFilters, {}, basePath)}#rental-results`;
    startTransition(() => router.push(href));
  }

  function handleChange(event: ChangeEvent<HTMLFormElement>) {
    const target = event.target;
    if (
      target instanceof HTMLSelectElement
      || (target instanceof HTMLInputElement && target.type === "checkbox")
    ) {
      navigateToFilters(event.currentTarget, false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigateToFilters(event.currentTarget, true);
  }

  return (
    <form
      id="search-filters"
      className="filters"
      action={`${basePath}#rental-results`}
      method="get"
      key={JSON.stringify(filters)}
      aria-busy={isPending}
      onChange={handleChange}
      onSubmit={handleSubmit}
    >
      {filters.lister && <input type="hidden" name="lister" value={filters.lister} />}
      <label className="field filter-city">
        <span className="field-label">City</span>
        <select name="city" defaultValue={filters.city ?? ""}>
          <option value="">Any city</option>
          {CITIES.map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      <label className="field filter-area">
        <span className="field-label">Area</span>
        <input name="area" value={areaDraft} onChange={(event) => setAreaDraft(event.target.value)}
          placeholder="e.g. Gulshan" />
      </label>
      <div className="pair filter-rent">
        <label className="field">
          <span className="field-label">Min (Rs)</span>
          <input name="minRent" type="number" min={0} step={1000} value={minRentDraft}
            onChange={(event) => setMinRentDraft(event.target.value)} placeholder="e.g. 50,000" />
        </label>
        <label className="field">
          <span className="field-label">Max (Rs)</span>
          <input name="maxRent" type="number" min={0} step={1000} value={maxRentDraft}
            onChange={(event) => setMaxRentDraft(event.target.value)} placeholder="e.g. 150,000" />
        </label>
      </div>
      <label className="field filter-bedrooms">
        <span className="field-label">Bedrooms</span>
        <select name="bedrooms" defaultValue={filters.bedrooms ?? ""}>
          <option value="">Any</option>
          {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} or more</option>)}
        </select>
      </label>
      <label className="field filter-type">
        <span className="field-label">Property type</span>
        <select name="type" defaultValue={filters.type ?? ""}>
          <option value="">Any type</option>
          {Object.entries(PROPERTY_TYPES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </label>
      <details className="filter-amenities">
        <summary>
          <span>Amenities</span>
          {filters.amenities.length > 0 && (
            <span className="filter-amenities-count" aria-label={`${filters.amenities.length} selected`}>
              {filters.amenities.length}
            </span>
          )}
        </summary>
        <div className="checks">
          {Object.entries(AMENITIES).map(([value, label]) => (
            <label key={value}>
              <input type="checkbox" name="amenities" value={value}
                defaultChecked={filters.amenities.includes(value as keyof typeof AMENITIES)} />
              {label}
            </label>
          ))}
        </div>
      </details>
      <label className="field filter-sort">
        <span className="field-label">Sort by</span>
        <select name="sort" defaultValue={filters.sort}>
          <option value="newest">Newest first</option>
          <option value="price_asc">Low to high</option>
          <option value="price_desc">High to low</option>
        </select>
      </label>
      <div className="filter-actions">
        <button className="button filter-submit" disabled={isPending} aria-live="polite">
          {isPending ? "Updating…" : "Show rentals"}
        </button>
        <Link
          href={`${basePath}${filters.lister ? "?lister=owner" : ""}#rental-results`}
          className="clear filter-clear"
          onClick={() => {
            setAreaDraft("");
            setMinRentDraft("");
            setMaxRentDraft("");
          }}
        >
          Reset
        </Link>
      </div>
    </form>
  );
}
