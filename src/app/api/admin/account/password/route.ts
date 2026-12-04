import { requireUser } from "@/server/auth/guards";
import { currentSessionHash } from "@/server/auth/session";
import { readJson, route } from "@/server/http";
import { changeAdminPassword } from "@/server/services/admin-account.service";
import { adminPasswordChangeSchema } from "@/server/validation/schemas";

export const PATCH = route(async (req) => {
  const admin = await requireUser("admin");
  const input = await readJson(req, adminPasswordChangeSchema);
  return changeAdminPassword(admin, input, await currentSessionHash());
});
