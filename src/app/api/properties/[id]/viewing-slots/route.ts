import { requireUser } from "@/server/auth/guards";
import { readJson, route, uuid } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { createSlot } from "@/server/services/viewing.service";
import { viewingSlotSchema } from "@/server/validation/schemas";

export const POST = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUser("home_owner", "agent");
  await rateLimit(`viewing-slots:${user.id}`, 60, 60 * 60 * 1000);
  const { startAt } = await readJson(req, viewingSlotSchema);
  return createSlot(user, uuid(id), startAt);
});
