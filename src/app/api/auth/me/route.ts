import { requireUser } from "@/server/auth/guards";
import { destroySession, getCurrentUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { route } from "@/server/http";

export const GET = route(async () => ({ user: await getCurrentUser() }));

export const DELETE = route(async () => {
  const user = await requireUser();
  const hexToDigits = (s: string) =>
    s.replace(/[a-f]/g, (c) => ({ a: "1", b: "2", c: "3", d: "4", e: "5", f: "6" }[c]!));
  const deletedPhone = `+99${hexToDigits(user.id.replace(/-/g, "")).slice(0, 10)}`;
  await db.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: {
        fullName: "Deleted User",
        email: `deleted_${user.id}@deleted.invalid`,
        phone: deletedPhone,
        passwordHash: "",
        googleSubject: null,
        accountStatus: "suspended",
      },
    });
    await tx.session.deleteMany({ where: { userId: user.id } });
  });
  await destroySession();
  return { ok: true };
});
