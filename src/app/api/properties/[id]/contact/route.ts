import { requireUser } from "@/server/auth/guards";
import { route, uuid } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { revealContact } from "@/server/services/property.service";

/** POST, because every reveal is recorded. */
export const POST = route<{ id: string }>(async (_req, { id }) => {
  const user = await requireUser();
  await rateLimit(`contact:${user.id}`, 30, 3_600_000);
  return revealContact(user, uuid(id));
});
