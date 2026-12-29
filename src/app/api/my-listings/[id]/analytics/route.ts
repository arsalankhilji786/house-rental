import { metric } from "@vercel/functions";
import { requireUser } from "@/server/auth/guards";
import { route, uuid } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { getListingAnalytics } from "@/server/services/analytics.service";
import { getOwned } from "@/server/services/property.service";

export const GET = route<{ id: string }>(async (_req, { id }) => {
  const startedAt = performance.now();
  let outcome = "error";
  try {
    const user = await requireUser("home_owner", "agent");
    await rateLimit(`listing-analytics:${user.id}`, 60, 60_000);
    const propertyId = uuid(id);
    await getOwned(user, propertyId);
    const analytics = await getListingAnalytics(propertyId);
    outcome = "success";
    return analytics;
  } finally {
    metric("my_listings.analytics.read", 1, { outcome });
    metric("my_listings.analytics.read.duration_ms", performance.now() - startedAt, { outcome });
  }
});
