import { metric } from "@vercel/functions";
import { requireUser } from "@/server/auth/guards";
import { readJson, route } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { registerAndroidPushToken, removeAndroidPushToken } from "@/server/services/android-push.service";
import { androidPushTokenSchema } from "@/server/validation/schemas";

export const runtime = "nodejs";

export const POST = route(async (req) => {
  const startedAt = performance.now();
  let outcome = "error";
  try {
    const user = await requireUser("tenant");
    await rateLimit(`android-push-token:${user.id}`, 30, 3_600_000);
    const { token } = await readJson(req, androidPushTokenSchema);
    await registerAndroidPushToken(user.id, token);
    outcome = "success";
    return { ok: true };
  } finally {
    metric("push.fcm.token_registrations", 1, { outcome });
    metric("push.fcm.token_registration.duration_ms", performance.now() - startedAt, { outcome });
  }
});

export const DELETE = route(async (req) => {
  const startedAt = performance.now();
  let outcome = "error";
  try {
    const user = await requireUser("tenant");
    await rateLimit(`android-push-token:${user.id}`, 30, 3_600_000);
    const { token } = await readJson(req, androidPushTokenSchema);
    await removeAndroidPushToken(user.id, token);
    outcome = "success";
    return { ok: true };
  } finally {
    metric("push.fcm.token_removals", 1, { outcome });
    metric("push.fcm.token_removal.duration_ms", performance.now() - startedAt, { outcome });
  }
});
