import { requireUser } from "@/server/auth/guards";
import { route, uuid } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { generateUserTemporaryPassword } from "@/server/services/admin-account.service";

export const POST = route<{ id: string }>(async (_req, { id }) => {
  const admin = await requireUser("admin");
  await rateLimit(`admin-temporary-password:${admin.id}`, 20, 60 * 60 * 1000);
  const result = await generateUserTemporaryPassword(admin, uuid(id));
  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
});
