import { after } from "next/server";
import { requireUser } from "@/server/auth/guards";
import { readJson, route, uuid } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { notifySavedSearchMatches } from "@/server/services/android-push.service";
import { setAvailability } from "@/server/services/property.service";
import { availabilitySchema } from "@/server/validation/schemas";

export const PATCH = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUser("home_owner", "agent");
  await rateLimit(`availability:${user.id}`, 30, 3_600_000);
  const { availabilityStatus } = await readJson(req, availabilitySchema);
  const { justPublished, ...result } = await setAvailability(user, uuid(id), availabilityStatus);
  if (justPublished) after(() => notifySavedSearchMatches(result.id));
  return result;
});
