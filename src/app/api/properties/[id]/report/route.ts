import { requireUser } from "@/server/auth/guards";
import { readJson, route, uuid } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { reportListing } from "@/server/services/moderation.service";
import { flagSchema } from "@/server/validation/schemas";

export const POST = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUser();
  await rateLimit(`report:${user.id}`, 10, 3_600_000);
  await reportListing(user, uuid(id), await readJson(req, flagSchema));
});
