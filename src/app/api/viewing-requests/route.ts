import { requireUser } from "@/server/auth/guards";
import { readJson, route } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { requestViewing } from "@/server/services/viewing.service";
import { viewingRequestSchema } from "@/server/validation/schemas";

export const POST = route(async (req) => {
  const user = await requireUser("tenant");
  await rateLimit(`viewing-request:${user.id}`, 10, 24 * 60 * 60 * 1000);
  const { slotId, message } = await readJson(req, viewingRequestSchema);
  return requestViewing(user, slotId, message);
});
