import type { SearchFilters as Filters } from "@/server/validation/schemas";

/** Builds a search URL from the current filters plus some changes. */
export function searchHref(
  filters: Filters,
  changes: Partial<Record<keyof Filters, unknown>>,
  basePath = "/",
) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...filters, page: 1, ...changes })) {
    if (Array.isArray(value)) value.forEach((v) => query.append(key, String(v)));
    else if (value !== undefined && value !== "" && !(key === "page" && value === 1)
      && !(key === "sort" && value === "newest")) {
      query.set(key, String(value));
    }
  }
  const text = query.toString();
  return text ? `${basePath}?${text}` : basePath;
}
