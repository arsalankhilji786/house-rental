import { createSession } from "@/server/auth/session";
import { clientIp, readJson, route } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { authenticateWithGoogle } from "@/server/services/google-auth.service";
import { googleSignupSchema } from "@/server/validation/schemas";
import { z } from "zod";

const googleAuthSchema = z.object({
  credential: z.string().min(1).max(8192),
  profile: googleSignupSchema.optional(),
});

export const POST = route(async (req) => {
  const ip = clientIp(req);
  await rateLimit(`google-auth:${ip ?? "unknown"}`, ip ? 30 : 500, 60 * 60 * 1000);

  const { credential, profile } = await readJson(req, googleAuthSchema);
  const result = await authenticateWithGoogle(credential, profile);
  if (result.needsProfile) return result;

  await createSession(result.userId);
  return {
    role: result.role,
    created: result.created,
    mustChangePassword: result.mustChangePassword,
  };
});
