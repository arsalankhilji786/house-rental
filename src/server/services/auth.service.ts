import "server-only";
import type { z } from "zod";
import { metric } from "@vercel/functions";
import { hashPassword, verifyPassword } from "../auth/password";
import { db } from "../db";
import { ApiError, conflict, forbidden } from "../errors";
import type { loginSchema, registerSchema } from "../validation/schemas";

export async function register(input: z.infer<typeof registerSchema>) {
  const existing = await db.user.findFirst({
    where: { OR: [{ email: input.email }, { phone: input.phone }] },
    select: { email: true },
  });
  if (existing) {
    const field = existing.email === input.email ? "email" : "phone";
    const message = `An account with this ${field === "email" ? "email" : "phone number"} already exists.`;
    throw conflict(message, { [field]: message });
  }

  const { password, ...profile } = input;
  return db.user.create({
    data: { ...profile, passwordHash: await hashPassword(password) },
    select: { id: true, role: true },
  });
}

export async function authenticate({ email, password }: z.infer<typeof loginSchema>) {
  const startedAt = performance.now();
  let outcome = "error";
  try {
    const user = await db.user.findUnique({
      where: { email },
      select: { id: true, role: true, passwordHash: true, accountStatus: true, isSystem: true },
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
    outcome = "success";
    return { id: user.id, role: user.role };
  } finally {
    metric("auth.login", 1, { outcome });
    metric("auth.login.duration_ms", performance.now() - startedAt, { outcome });
  }
}
