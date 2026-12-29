import { createSession, destroySession, getCurrentUser } from "@/server/auth/session";
import { clientIp, readJson, route } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { register } from "@/server/services/auth.service";
import { registerSchema } from "@/server/validation/schemas";

export const POST = route(async (req) => {
  // Without a known address everyone shares one counter, so its limit is much higher.
  const ip = clientIp(req);
  await rateLimit(`register:${ip ?? "unknown"}`, ip ? 20 : 500, 60 * 60 * 1000);
  const input = await readJson(req, registerSchema);
  const user = await register(input);
  await destroySession();
  await createSession(user.id);
  const fullUser = await getCurrentUser();
  return {
    role: user.role,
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
