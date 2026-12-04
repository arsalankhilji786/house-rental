import { requireUser } from "@/server/auth/guards";
import { readJson, route } from "@/server/http";
import { createAdminAccount } from "@/server/services/admin-account.service";
import { adminAccountCreateSchema } from "@/server/validation/schemas";

export const POST = route(async (req) => {
  const admin = await requireUser("admin");
  const input = await readJson(req, adminAccountCreateSchema);
  return createAdminAccount(admin, input);
});
