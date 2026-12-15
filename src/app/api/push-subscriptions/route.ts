import { requireUser } from "@/server/auth/guards";
import { readJson, route } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { getPublicVapidKey, registerPushSubscription, removePushSubscription } from "@/server/services/push.service";
import { pushSubscriptionSchema, removePushSubscriptionSchema } from "@/server/validation/schemas";

export const GET = route(async () => {
  await requireUser();
  return { publicKey: getPublicVapidKey() };
});

export const POST = route(async (req) => {
  const user = await requireUser();
  await rateLimit(`push-subscribe:${user.id}`, 20, 60 * 60 * 1000);
  const subscription = await readJson(req, pushSubscriptionSchema);
  await registerPushSubscription(user, subscription);
});

export const DELETE = route(async (req) => {
  const user = await requireUser();
  await rateLimit(`push-unsubscribe:${user.id}`, 50, 60 * 60 * 1000);
  const { endpoint } = await readJson(req, removePushSubscriptionSchema);
  await removePushSubscription(user, endpoint);
});
