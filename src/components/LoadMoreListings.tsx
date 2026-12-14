"use client";

import { useState } from "react";
import type { PropertyCardData } from "@/server/services/property.service";
import { api, ApiClientError } from "@/lib/api-client";
import { PropertyCard } from "./PropertyCard";

type SearchPage = {
  items: PropertyCardData[];
  total: number;
  page: number;
  pages: number;
};

export function LoadMoreListings({
  initialItems,
  initialPage,
  initialPages,
  query,
  total,
}: {
  initialItems: PropertyCardData[];
  initialPage: number;
  initialPages: number;
  query: string;
  total: number;
}) {
  const [items, setItems] = useState(initialItems);
  const [page, setPage] = useState(initialPage);
  const [pages, setPages] = useState(initialPages);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadMore() {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams(query);
      params.set("page", String(page + 1));
      const result = await api<SearchPage>(`/api/properties?${params.toString()}`);
      setItems((current) => {
        const shown = new Set(current.map((item) => item.id));
        return [...current, ...result.items.filter((item) => !shown.has(item.id))];
      });
      setPage(result.page);
      setPages(result.pages);
    } catch (cause) {
      setError(cause instanceof ApiClientError ? cause.message : "Could not load more rentals. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="grid-cards">
        {items.map((property) => <PropertyCard key={property.id} property={property} />)}
      </div>
      <div className="load-more">
        <p aria-live="polite">Showing {items.length} of {total} rentals</p>
        {page < pages && (
          <button type="button" className="button" disabled={loading} onClick={loadMore}>
            {loading ? "Loading rentals…" : "Load more rentals"}
          </button>
        )}
        {error && <p className="field-error" role="alert">{error}</p>}
      </div>
    </>
  );
}
