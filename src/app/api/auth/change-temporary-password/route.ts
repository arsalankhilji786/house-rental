import { currentSessionHash } from "@/server/auth/session";
import { requirePasswordChangeUser } from "@/server/auth/guards";
import { readJson, route } from "@/server/http";
import { changeTemporaryPassword } from "@/server/services/auth.service";
import { forcedPasswordChangeSchema } from "@/server/validation/schemas";

export const POST = route(async (req) => {
  const user = await requirePasswordChangeUser();
  const input = await readJson(req, forcedPasswordChangeSchema);
  await changeTemporaryPassword(user.id, input, await currentSessionHash());
  return { role: user.role };
});
