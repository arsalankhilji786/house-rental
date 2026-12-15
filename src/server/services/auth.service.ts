import "server-only";
import type { z } from "zod";
import { metric } from "@vercel/functions";
import { hashPassword, verifyPassword } from "../auth/password";
import { db } from "../db";
import { ApiError, conflict, forbidden } from "../errors";
import type { forcedPasswordChangeSchema, loginSchema, registerSchema } from "../validation/schemas";

export async function register(input: z.infer<typeof registerSchema>) {
  const startedAt = performance.now();
  let outcome = "error";
  try {
    const existing = await db.user.findFirst({
      where: { OR: [{ email: input.email }, { phone: input.phone }] },
      select: { email: true },
    });
    if (existing) {
      const field = existing.email === input.email ? "email" : "phone";
      const message = `An account with this ${field === "email" ? "email" : "phone number"} already exists.`;
      outcome = "conflict";
      throw conflict(message, { [field]: message });
    }

    const { password, ...profile } = input;
    const user = await db.user.create({
      data: { ...profile, passwordHash: await hashPassword(password) },
      select: { id: true, role: true, email: true, fullName: true },
    });
    outcome = "created";
    return user;
  } finally {
    metric("auth.register", 1, { outcome });
    metric("auth.register.duration_ms", performance.now() - startedAt, { outcome });
  }
}

export async function authenticate({ email, password }: z.infer<typeof loginSchema>) {
  const startedAt = performance.now();
  let outcome = "error";
  try {
    const user = await db.user.findUnique({
      where: { email },
      select: {
        id: true,
        role: true,
        passwordHash: true,
        accountStatus: true,
        isSystem: true,
        mustChangePassword: true,
        temporaryPasswordExpiresAt: true,
      },
    });
    const valid = await verifyPassword(password, user?.passwordHash);
    if (!user || !valid || user.isSystem) {
      outcome = user?.isSystem ? "system_account_blocked" : "invalid_credentials";
      throw new ApiError(401, "Email or password is incorrect.");
    }
    if (user.accountStatus !== "active") {
      outcome = "suspended";
      throw forbidden("This account is suspended. Contact support.");
    }
    if (user.mustChangePassword && user.temporaryPasswordExpiresAt && user.temporaryPasswordExpiresAt <= new Date()) {
      outcome = "temporary_password_expired";
      throw forbidden("This temporary password expired. Contact an admin to generate another.");
    }
    outcome = "success";
    return { id: user.id, role: user.role, mustChangePassword: user.mustChangePassword };
  } finally {
    metric("auth.login", 1, { outcome });
    metric("auth.login.duration_ms", performance.now() - startedAt, { outcome });
  }
}

export async function changeTemporaryPassword(
  userId: string,
  input: z.infer<typeof forcedPasswordChangeSchema>,
  sessionHash: string | null,
) {
  if (!sessionHash) throw forbidden("Sign in again before changing your password.");
  const startedAt = performance.now();
  let outcome = "error";
  try {
    const current = await db.user.findUnique({
      where: { id: userId },
      select: { passwordHash: true, mustChangePassword: true },
    });
    if (!current?.mustChangePassword) {
      throw forbidden("This temporary password is no longer active. Sign in again.");
    }
    if (await verifyPassword(input.password, current.passwordHash)) {
      throw forbidden("Choose a password different from the temporary password.");
    }
    const passwordHash = await hashPassword(input.password);
    const result = await db.$transaction(async (tx) => {
      const updated = await tx.user.updateMany({
        where: {
          id: userId,
          mustChangePassword: true,
          accountStatus: "active",
          passwordHash: current.passwordHash,
        },
        data: {
          passwordHash,
          mustChangePassword: false,
          temporaryPasswordExpiresAt: null,
        },
      });
      if (updated.count !== 1) {
        throw forbidden("This temporary password is no longer active. Sign in again.");
      }
      await tx.session.deleteMany({
        where: { userId, tokenHash: { not: sessionHash } },
      });
      return { ok: true };
    });
    outcome = "success";
    return result;
  } finally {
    metric("auth.temporary_password_change", 1, { outcome });
    metric("auth.temporary_password_change.duration_ms", performance.now() - startedAt, { outcome });
  }
}
