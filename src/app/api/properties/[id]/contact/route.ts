import { requireUser } from "@/server/auth/guards";
import { route, uuid } from "@/server/http";
import { revealContact } from "@/server/services/property.service";

/** POST, because every reveal is recorded. */
export const POST = route<{ id: string }>(async (_req, { id }) => {
  const user = await requireUser();
  return revealContact(user, uuid(id));
});
