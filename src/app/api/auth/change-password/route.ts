import { requireUser } from "@/server/auth/guards";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import { currentSessionHash } from "@/server/auth/session";
import { db } from "@/server/db";
import { forbidden } from "@/server/errors";
import { readJson, route } from "@/server/http";
import { changePasswordSchema } from "@/server/validation/schemas";

export const POST = route(async (req) => {
  const user = await requireUser();
  const input = await readJson(req, changePasswordSchema);
  const current = await db.user.findUnique({
    where: { id: user.id },
    select: { passwordHash: true },
  });
  if (!current) throw forbidden("User not found.");
  if (current.passwordHash && !(await verifyPassword(input.currentPassword, current.passwordHash))) {
    throw forbidden("Current password is incorrect.");
  }
  const passwordHash = await hashPassword(input.newPassword);
  const sessionHash = await currentSessionHash();
  if (!sessionHash) throw forbidden("Sign in again before changing your password.");
  await db.$transaction(async (tx) => {
    await tx.user.update({ where: { id: user.id }, data: { passwordHash } });
    await tx.session.deleteMany({
      where: { userId: user.id, NOT: { tokenHash: sessionHash } },
    });
  });
  return { ok: true };
});
