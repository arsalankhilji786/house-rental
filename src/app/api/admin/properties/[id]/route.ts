import { requireUser } from "@/server/auth/guards";
import { readJson, route, uuid } from "@/server/http";
import { setListingBlock } from "@/server/services/moderation.service";
import { propertyModerationSchema } from "@/server/validation/schemas";

export const PATCH = route<{ id: string }>(async (req, { id }) => {
  const admin = await requireUser("admin");
  const { blockedReason } = await readJson(req, propertyModerationSchema);
  await setListingBlock(uuid(id), blockedReason, admin);
});
