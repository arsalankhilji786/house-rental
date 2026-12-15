import "server-only";
import { randomBytes } from "node:crypto";
import { metric } from "@vercel/functions";
import { OAuth2Client } from "google-auth-library";
import type { z } from "zod";
import { hashPassword } from "../auth/password";
import { db } from "../db";
import { ApiError, forbidden, unauthorized } from "../errors";
import { rateLimit } from "../rate-limit";
import type { UserRole } from "../../lib/constants";
import type { googleSignupSchema } from "../validation/schemas";

const googleClient = new OAuth2Client();

type GoogleSignup = z.infer<typeof googleSignupSchema>;
type GoogleAuthResult =
  | { needsProfile: true; email: string; fullName: string }
  | {
      needsProfile: false;
      userId: string;
      role: UserRole;
      created: boolean;
      mustChangePassword: boolean;
    };

export async function authenticateWithGoogle(
  credential: string,
  profile?: GoogleSignup,
): Promise<GoogleAuthResult> {
  const startedAt = performance.now();
  let outcome = "error";
  try {
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!clientId) {
      outcome = "not_configured";
      throw new ApiError(503, "Google sign-in is not configured yet.");
    }

    let payload;
    try {
      const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: clientId });
      payload = ticket.getPayload();
    } catch {
      outcome = "verification_failed";
      throw unauthorized("Google could not verify this sign-in. Please try again.");
    }

    if (!payload?.sub || !payload.email || payload.email_verified !== true) {
      outcome = "unverified_email";
      throw unauthorized("Use a Google account with a verified email address.");
    }

    const email = payload.email.trim().toLowerCase();
    await rateLimit(`google-auth-email:${email}`, 10, 60 * 60 * 1000);
    const existing = await db.user.findUnique({
      where: { googleSubject: payload.sub },
      select: { id: true, role: true, accountStatus: true, isSystem: true, mustChangePassword: true },
    });

    let user = existing;
    let created = false;
    if (!user) {
      const emailUser = await db.user.findUnique({
        where: { email },
        select: {
          id: true,
          role: true,
          accountStatus: true,
          isSystem: true,
          googleSubject: true,
          mustChangePassword: true,
        },
      });

      if (emailUser) {
        if (emailUser.isSystem) {
          outcome = "system_account_blocked";
          throw unauthorized("This account cannot sign in.");
        }
        if (emailUser.googleSubject && emailUser.googleSubject !== payload.sub) {
          outcome = "identity_conflict";
          throw unauthorized("This email is connected to a different Google account.");
        }
        user = await db.user.update({
          where: { id: emailUser.id },
          data: { googleSubject: payload.sub },
          select: { id: true, role: true, accountStatus: true, isSystem: true, mustChangePassword: true },
        });
      } else if (profile) {
        user = await db.user.create({
          data: {
            ...profile,
            email,
            googleSubject: payload.sub,
            passwordHash: await hashPassword(randomBytes(32).toString("base64url")),
          },
          select: { id: true, role: true, accountStatus: true, isSystem: true, mustChangePassword: true },
        });
        created = true;
      } else {
        outcome = "profile_required";
        return {
          needsProfile: true,
          email,
          fullName: payload.name?.trim().slice(0, 120) || email.split("@")[0].slice(0, 120),
        };
      }
    }

    if (user.isSystem) {
      outcome = "system_account_blocked";
      throw unauthorized("This account cannot sign in.");
    }
    if (user.accountStatus !== "active") {
      outcome = "suspended";
      throw forbidden("This account is suspended. Contact support.");
    }
    outcome = created ? "created" : "success";
    return {
      needsProfile: false,
      userId: user.id,
      role: user.role,
      created,
      mustChangePassword: user.mustChangePassword,
    };
  } finally {
    metric("auth.google", 1, { outcome });
    metric("auth.google.duration_ms", performance.now() - startedAt, { outcome });
  }
}
