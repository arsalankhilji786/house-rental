import { requireUser } from "@/server/auth/guards";
import { readJson, route } from "@/server/http";
import { updateAdminProfile } from "@/server/services/admin-account.service";
import { adminProfileSchema } from "@/server/validation/schemas";

export const PATCH = route(async (req) => {
  const admin = await requireUser("admin");
  const input = await readJson(req, adminProfileSchema);
  return updateAdminProfile(admin, input);
});
