import { after } from "next/server";
import { metric } from "@vercel/functions";
import { requireUser } from "@/server/auth/guards";
import { readJson, route, uuid } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { notifySavedSearchMatches } from "@/server/services/android-push.service";
import { setAvailability } from "@/server/services/property.service";
import { z } from "zod";

const schema = z.object({
  status: z.enum(["available", "rented", "hidden"]),
});

export const PATCH = route<{ id: string }>(async (req, { id }) => {
  const startedAt = performance.now();
  let outcome = "error";
  try {
    const user = await requireUser("home_owner", "agent");
    await rateLimit(`availability:${user.id}`, 30, 3_600_000);
    const { status } = await readJson(req, schema);
    const { justPublished, ...result } = await setAvailability(user, uuid(id), status);
    if (justPublished) after(() => notifySavedSearchMatches(result.id));
    outcome = "success";
    return result;
  } finally {
    metric("my_listings.availability.update", 1, { outcome });
    metric("my_listings.availability.update.duration_ms", performance.now() - startedAt, { outcome });
  }
});
