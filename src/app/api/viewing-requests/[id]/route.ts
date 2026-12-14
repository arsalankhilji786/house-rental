import { requireUser } from "@/server/auth/guards";
import { readJson, route, uuid } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { respondToViewing } from "@/server/services/viewing.service";
import { viewingDecisionSchema } from "@/server/validation/schemas";

export const PATCH = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUser("home_owner", "agent");
  await rateLimit(`viewing-decision:${user.id}`, 100, 60 * 60 * 1000);
  const { decision } = await readJson(req, viewingDecisionSchema);
  await respondToViewing(user, uuid(id), decision);
});
