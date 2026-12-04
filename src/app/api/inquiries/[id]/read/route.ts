import { requireUser } from "@/server/auth/guards";
import { route, uuid } from "@/server/http";
import { markRead } from "@/server/services/inquiry.service";

export const PATCH = route<{ id: string }>(async (_req, { id }) => {
  const user = await requireUser("home_owner", "agent");
  await markRead(user, uuid(id));
});
