import { createSession, destroySession, getCurrentUser } from "@/server/auth/session";
import { clientIp, readJson, route } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { authenticate } from "@/server/services/auth.service";
import { loginSchema } from "@/server/validation/schemas";

export const POST = route(async (req) => {
  const input = await readJson(req, loginSchema);
  const ip = clientIp(req);
  if (ip) await rateLimit(`login:ip:${ip}`, 50, 15 * 60 * 1000);
  await rateLimit(`login:email:${input.email}`, 10, 15 * 60 * 1000);
  const user = await authenticate(input);
  await destroySession(); // never reuse a session across sign-ins
  await createSession(user.id);
  const fullUser = await getCurrentUser();
  return {
    role: user.role,
    mustChangePassword: user.mustChangePassword,
    user: fullUser
      ? {
          id: fullUser.id,
          fullName: fullUser.fullName,
          email: fullUser.email,
          role: fullUser.role,
          verificationStatus: fullUser.verificationStatus,
        }
      : null,
  };
});
