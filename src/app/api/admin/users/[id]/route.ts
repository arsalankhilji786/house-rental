import { requireUser } from "@/server/auth/guards";
import { readJson, route, uuid } from "@/server/http";
import { setAccountStatus } from "@/server/services/moderation.service";
import { userModerationSchema } from "@/server/validation/schemas";

export const PATCH = route<{ id: string }>(async (req, { id }) => {
  const admin = await requireUser("admin");
  const { accountStatus } = await readJson(req, userModerationSchema);
  await setAccountStatus(admin, uuid(id), accountStatus);
});
