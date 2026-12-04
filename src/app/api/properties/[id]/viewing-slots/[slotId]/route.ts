import { requireUser } from "@/server/auth/guards";
import { route, uuid } from "@/server/http";
import { removeSlot } from "@/server/services/viewing.service";

export const DELETE = route<{ id: string; slotId: string }>(async (_req, { id, slotId }) => {
  const user = await requireUser("home_owner", "agent");
  await removeSlot(user, uuid(id), uuid(slotId));
});
