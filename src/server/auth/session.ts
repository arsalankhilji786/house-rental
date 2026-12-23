import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { randomToken, sha256 } from "../crypto";
import { db } from "../db";
import { env } from "../env";

const COOKIE = "session";
const LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;

/** Fields that are safe to pass around the app. No password hash. */
const sessionUser = {
  id: true,
  fullName: true,
  email: true,
  phone: true,
  role: true,
  verificationStatus: true,
  accountStatus: true,
  isSystem: true,
  agencyName: true,
  mustChangePassword: true,
  hasPaidBadge: true,
} as const;

export async function createSession(userId: string) {
  const token = randomToken();
  const expiresAt = new Date(Date.now() + LIFETIME_MS);
  await db.session.deleteMany({ where: { userId, expiresAt: { lt: new Date() } } });
  await db.session.create({ data: { tokenHash: sha256(token), userId, expiresAt } });

  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.appUrl.protocol === "https:",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { tokenHash: sha256(token) } });
  jar.delete(COOKIE);
}

export async function currentSessionHash() {
  const token = (await cookies()).get(COOKIE)?.value;
  return token ? sha256(token) : null;
}

/**
 * Looks the user up in the database on every request, so suspensions and
 * verification changes apply immediately.
 */
export const getCurrentUser = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const session = await db.session.findUnique({
    where: { tokenHash: sha256(token) },
    select: { expiresAt: true, user: { select: sessionUser } },
  });
  if (!session || session.expiresAt < new Date()) return null;
  return session.user.accountStatus === "active" && !session.user.isSystem ? session.user : null;
});

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;
