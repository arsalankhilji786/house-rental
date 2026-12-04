import { requireUser } from "@/server/auth/guards";
import { readJson, route, uuid } from "@/server/http";
import { resolveFlag } from "@/server/services/moderation.service";
import { flagActionSchema } from "@/server/validation/schemas";

export const PATCH = route<{ id: string }>(async (req, { id }) => {
  const admin = await requireUser("admin");
  await resolveFlag(admin, uuid(id), await readJson(req, flagActionSchema));
});
