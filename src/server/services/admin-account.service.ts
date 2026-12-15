import "server-only";
import { randomBytes } from "node:crypto";
import { metric } from "@vercel/functions";
import type { z } from "zod";
import type { CurrentUser } from "../auth/session";
import { hashPassword, verifyPassword } from "../auth/password";
import { db } from "../db";
import { badRequest, conflict, forbidden, notFound } from "../errors";
import type {
  adminAccountCreateSchema,
  adminPasswordChangeSchema,
  adminProfileSchema,
} from "../validation/schemas";

async function getActiveAdmin(adminId: string) {
  const admin = await db.user.findUnique({
    where: { id: adminId },
    select: { role: true, accountStatus: true, passwordHash: true },
  });
  if (!admin || admin.role !== "admin" || admin.accountStatus !== "active") {
    throw forbidden("An active admin account is required.");
  }
  return admin;
}

async function verifyCurrentPassword(password: string, passwordHash: string) {
  if (!(await verifyPassword(password, passwordHash))) {
    throw forbidden("Your current password is incorrect.");
  }
}

export async function createAdminAccount(
  admin: CurrentUser,
  input: z.infer<typeof adminAccountCreateSchema>,
) {
  const current = await getActiveAdmin(admin.id);
  await verifyCurrentPassword(input.currentPassword, current.passwordHash);

  const existing = await db.user.findFirst({
    where: { OR: [{ email: input.email }, { phone: input.phone }] },
    select: { email: true, phone: true },
  });
  if (existing) {
    const field = existing.email === input.email ? "email" : "phone";
    const message = field === "email" ? "This email is already in use." : "This phone number is already in use.";
    throw conflict(message, { [field]: message });
  }

  const created = await db.user.create({
    data: {
      fullName: input.fullName,
      email: input.email,
      phone: input.phone,
      passwordHash: await hashPassword(input.password),
      role: "admin",
      verificationStatus: "unverified",
      accountStatus: "active",
    },
    select: { id: true, fullName: true, email: true, phone: true, role: true, accountStatus: true },
  });
  return created;
}

export async function updateAdminProfile(admin: CurrentUser, input: z.infer<typeof adminProfileSchema>) {
  await getActiveAdmin(admin.id);

  const existing = await db.user.findFirst({
    where: { id: { not: admin.id }, OR: [{ email: input.email }, { phone: input.phone }] },
    select: { email: true, phone: true },
  });
  if (existing) {
    const field = existing.email === input.email ? "email" : "phone";
    const message = field === "email" ? "This email is already in use." : "This phone number is already in use.";
    throw conflict(message, { [field]: message });
  }

  return db.user.update({
    where: { id: admin.id },
    data: { fullName: input.fullName, email: input.email, phone: input.phone },
    select: { fullName: true, email: true, phone: true },
  });
}

export async function changeAdminPassword(
  admin: CurrentUser,
  input: z.infer<typeof adminPasswordChangeSchema>,
  sessionHash: string | null,
) {
  if (!sessionHash) throw forbidden("Sign in again before changing your password.");
  const current = await getActiveAdmin(admin.id);
  await verifyCurrentPassword(input.currentPassword, current.passwordHash);
  if (await verifyPassword(input.newPassword, current.passwordHash)) {
    throw badRequest("Choose a password different from your current one.");
  }

  const passwordHash = await hashPassword(input.newPassword);
  await db.$transaction(async (tx) => {
    await tx.user.update({ where: { id: admin.id }, data: { passwordHash } });
    await tx.session.deleteMany({
      where: { userId: admin.id, tokenHash: { not: sessionHash } },
    });
  });
  return { ok: true };
}

export async function generateUserTemporaryPassword(admin: CurrentUser, userId: string) {
  const startedAt = performance.now();
  let outcome = "error";
  try {
    await getActiveAdmin(admin.id);
    if (admin.id === userId) throw badRequest("Use your own account settings to change your password.");

    const user = await db.user.findUnique({
      where: { id: userId },
      select: {
        passwordHash: true,
        accountStatus: true,
        isSystem: true,
      },
    });
    if (!user || user.isSystem) throw notFound("User not found.");
    if (user.accountStatus !== "active") throw conflict("Enable the account before generating a temporary password.");

    const temporaryPassword = randomBytes(24).toString("base64url");
    const passwordHash = await hashPassword(temporaryPassword);
    const now = new Date();
    await db.$transaction(async (tx) => {
      const updated = await tx.user.updateMany({
        where: {
          id: userId,
          passwordHash: user.passwordHash,
          accountStatus: "active",
          isSystem: false,
        },
        data: {
          passwordHash,
          mustChangePassword: true,
          temporaryPasswordExpiresAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
        },
      });
      if (updated.count !== 1) {
        throw conflict("The user account changed. Refresh and try again.");
      }
      await tx.session.deleteMany({ where: { userId } });
    });

    outcome = "generated";
    return { temporaryPassword };
  } finally {
    metric("auth.admin_temporary_password", 1, { outcome });
    metric("auth.admin_temporary_password.duration_ms", performance.now() - startedAt, { outcome });
  }
}
