import { requireUser } from "@/server/auth/guards";
import { metric } from "@vercel/functions";
import { badRequest } from "@/server/errors";
import { route } from "@/server/http";
import { listAdminProperties } from "@/server/services/moderation.service";

export const GET = route(async (req) => {
  const startedAt = performance.now();
  let outcome = "error";
  try {
    await requireUser("admin");
    const query = req.nextUrl.searchParams.get("q")?.trim() ?? undefined;
    if (query && query.length > 254) throw badRequest("Search query is too long.");

    const statusParam = req.nextUrl.searchParams.get("status");
    const statuses = ["available", "hidden", "rented"] as const;
    if (statusParam !== null && !statuses.includes(statusParam as (typeof statuses)[number])) {
      throw badRequest("Invalid listing status.");
    }
    const status = statusParam === null ? undefined : statusParam as (typeof statuses)[number];

    const pageParam = req.nextUrl.searchParams.get("page");
    const page = pageParam === null ? 1 : Number(pageParam);
    if (!Number.isInteger(page) || page < 1) throw badRequest("Invalid page number.");

    const result = await listAdminProperties({
      query,
      availabilityStatus: status,
      page,
    });
    outcome = "success";
    return result;
  } finally {
    metric("admin.properties.list", 1, { outcome });
    metric("admin.properties.list.duration_ms", performance.now() - startedAt, { outcome });
  }
});
