import { requireUser } from "@/server/auth/guards";
import { route, uuid } from "@/server/http";
import { createDocumentLink } from "@/server/services/verification.service";

/** POST, because every call is recorded in the access log. */
export const POST = route<{ id: string }>(async (_req, { id }) => {
  const user = await requireUser();
  return createDocumentLink(user, uuid(id));
});
