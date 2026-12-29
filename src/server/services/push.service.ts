import "server-only";
import { metric } from "@vercel/functions";
import { sendNotification, setVapidDetails } from "web-push";
import type { CurrentUser } from "../auth/session";
import { db } from "../db";
import { env } from "../env";
import { notifyAndroidUser } from "./android-push.service";
import type { pushSubscriptionSchema } from "../validation/schemas";
import type { z } from "zod";

type PushSubscriptionInput = z.infer<typeof pushSubscriptionSchema>;
export type PushEvent = "inquiry" | "reply" | "viewing_request" | "viewing_response";

export type PushMessage = {
  kind: PushEvent;
  title: string;
  body: string;
  url: string;
  propertyId?: string;
};

export function getPublicVapidKey() {
  if (
    !process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ||
    !process.env.VAPID_PRIVATE_KEY ||
    !process.env.VAPID_SUBJECT
  ) return null;
  return process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
}

export async function registerPushSubscription(user: CurrentUser, subscription: PushSubscriptionInput) {
  await db.pushSubscription.upsert({
    where: { endpoint: subscription.endpoint },
    create: {
      userId: user.id,
      endpoint: subscription.endpoint,
      p256dh: subscription.keys.p256dh,
      auth: subscription.keys.auth,
    },
    update: {
      userId: user.id,
      p256dh: subscription.keys.p256dh,
      auth: subscription.keys.auth,
    },
  });
}

export async function removePushSubscription(user: CurrentUser, endpoint: string) {
  await db.pushSubscription.deleteMany({ where: { userId: user.id, endpoint } });
}

function getStatusCode(error: unknown) {
  return error && typeof error === "object" && "statusCode" in error &&
    typeof error.statusCode === "number"
    ? error.statusCode
    : undefined;
}

export async function sendPushNotification(userId: string, message: PushMessage) {
  const startedAt = performance.now();
  let outcome = "error";
  const androidDispatch = notifyAndroidUser(userId, {
    kind: message.kind,
    title: message.title,
    body: message.body,
    propertyId: message.propertyId,
    url: message.url,
  });
  try {
    const subscriptions = await db.pushSubscription.findMany({
      where: { userId },
      select: { id: true, endpoint: true, p256dh: true, auth: true },
    });
    if (!subscriptions.length) {
      outcome = "no_subscriptions";
      return;
    }

    setVapidDetails(env.pushVapidSubject, env.pushVapidPublicKey, env.pushVapidPrivateKey);
    const payload = JSON.stringify({ title: message.title, body: message.body, url: message.url });
    const results = await Promise.allSettled(subscriptions.map((subscription) =>
      sendNotification(
        {
          endpoint: subscription.endpoint,
          keys: { p256dh: subscription.p256dh, auth: subscription.auth },
        },
        payload,
        { TTL: 60 * 60, urgency: "normal" },
      ),
    ));

    let sent = 0;
    let failed = 0;
    const expiredIds: string[] = [];
    for (let index = 0; index < results.length; index++) {
      const result = results[index]!;
      if (result.status === "fulfilled") {
        sent++;
        continue;
      }

      const status = getStatusCode(result.reason);
      if (status === 404 || status === 410) {
        expiredIds.push(subscriptions[index]!.id);
      } else {
        failed++;
        console.error("Web Push delivery failed.", { status: status ?? "UNKNOWN", kind: message.kind });
      }
    }

    if (expiredIds.length) {
      await db.pushSubscription.deleteMany({
        where: { id: { in: expiredIds }, userId },
      });
    }
    outcome = failed ? (sent ? "partial" : "failed") : sent ? "sent" : "expired";
  } catch (error) {
    const status = getStatusCode(error);
    console.error("Web Push dispatch failed.", { status: status ?? "UNKNOWN", kind: message.kind });
  } finally {
    await androidDispatch;
    metric("push.dispatches", 1, { kind: message.kind, outcome });
    metric("push.dispatch.duration_ms", performance.now() - startedAt, { kind: message.kind, outcome });
  }
}
