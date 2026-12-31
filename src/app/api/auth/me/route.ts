import { requireUser } from "@/server/auth/guards";
import { destroySession, getCurrentUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { readJson, route } from "@/server/http";
import { updateProfileSchema } from "@/server/validation/schemas";

export const GET = route(async () => ({ user: await getCurrentUser() }));

export const PATCH = route(async (req) => {
  const user = await requireUser();
  const input = await readJson(req, updateProfileSchema);
  const updated = await db.user.update({
    where: { id: user.id },
    select: {
      id: true, fullName: true, email: true, phone: true, role: true,
      agencyName: true, verificationStatus: true, accountStatus: true,
      hasPaidBadge: true, googleSubject: true,
    },
    data: {
      fullName: input.fullName,
      phone: input.phone,
      ...(input.agencyName !== undefined ? { agencyName: input.agencyName } : {}),
    },
  });
  return { user: updated };
});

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
