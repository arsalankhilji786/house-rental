import "server-only";
import { redirect } from "next/navigation";
import type { UserRole } from "@/lib/constants";
import { forbidden, unauthorized } from "../errors";
import { getCurrentUser } from "./session";

/** For API routes: throws 401 or 403. */
export async function requireUser(...roles: UserRole[]) {
  const user = await getCurrentUser();
  if (!user) throw unauthorized();
  if (user.mustChangePassword) {
    throw forbidden("Set a new password before using the rest of the site.");
  }
  if (roles.length && !roles.includes(user.role)) throw forbidden();
  return user;
}

export async function requirePasswordChangeUser() {
  const user = await getCurrentUser();
  if (!user) throw unauthorized();
  if (!user.mustChangePassword) throw forbidden("No temporary password change is required.");
  return user;
}

/** For pages: sends people to the right place instead of showing an error. */
export async function requirePageUser(nextPath: string, ...roles: UserRole[]) {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  if (user.mustChangePassword && nextPath !== "/change-password") redirect("/change-password");
  if (roles.length && !roles.includes(user.role)) redirect("/dashboard");
  return user;
}
