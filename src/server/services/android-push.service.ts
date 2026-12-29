import "server-only";

import { metric } from "@vercel/functions";
import { JWT } from "google-auth-library";
import { z } from "zod";
import { db } from "../db";
import { searchSchema } from "../validation/schemas";

const serviceAccountSchema = z.object({
  type: z.literal("service_account"),
  project_id: z.string().min(1),
  private_key: z.string().min(1),
  client_email: z.email(),
});

const FCM_SCOPE = "https://www.googleapis.com/auth/firebase.messaging";
const propertyNotificationFields = {
  id: true,
  title: true,
  city: true,
  area: true,
  monthlyRent: true,
  bedrooms: true,
  propertyType: true,
  listerType: true,
  amenities: true,
} as const;

type SearchableProperty = {
  city: string;
  area: string;
  monthlyRent: number;
  bedrooms: number;
  propertyType: string;
  listerType: string;
  amenities: string[];
};

function parseSavedQuery(query: string) {
  const params = new URLSearchParams(query.startsWith("?") ? query.slice(1) : query);
  return searchSchema.parse({
    ...Object.fromEntries(params),
    amenities: params.getAll("amenities"),
  });
}

function matchesSavedSearch(property: SearchableProperty, query: string) {
  const filters = parseSavedQuery(query);
  return (!filters.city || property.city === filters.city)
    && (!filters.area || property.area.toLocaleLowerCase().includes(filters.area.toLocaleLowerCase()))
    && (filters.minRent === undefined || property.monthlyRent >= filters.minRent)
    && (filters.maxRent === undefined || property.monthlyRent <= filters.maxRent)
    && (filters.bedrooms === undefined || property.bedrooms >= filters.bedrooms)
    && (!filters.type || property.propertyType === filters.type)
    && (filters.lister !== "owner" || property.listerType === "home_owner")
    && filters.amenities.every((amenity) => property.amenities.includes(amenity));
}

export async function registerAndroidPushToken(userId: string, token: string) {
  await db.androidPushToken.upsert({
    where: { token },
    create: { userId, token },
    update: { userId },
  });
}

export async function removeAndroidPushToken(userId: string, token: string) {
  await db.androidPushToken.deleteMany({ where: { userId, token } });
}

async function sendToDevice(
  token: string,
  projectId: string,
  accessToken: string,
  notification: { kind: string; title: string; body: string; propertyId?: string; url?: string },
) {
  const response = await fetch(
    `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/messages:send`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: {
          token,
          data: {
            kind: notification.kind,
            title: notification.title,
            body: notification.body,
            ...(notification.propertyId ? { propertyId: notification.propertyId } : {}),
            ...(notification.url ? { url: notification.url } : {}),
          },
          android: {
            priority: "HIGH",
          },
        },
      }),
    },
  );
  const result = await response.json().catch(() => null);
  if (response.ok) return;

  const details = z.object({
    error: z.object({
      details: z.array(z.object({ errorCode: z.string().optional() }).passthrough()).optional(),
    }).passthrough(),
  }).safeParse(result);
  if (details.success && details.data.error.details?.some(({ errorCode }) => errorCode === "UNREGISTERED")) {
    await db.androidPushToken.deleteMany({ where: { token } });
  }
  throw new Error(`Firebase Cloud Messaging returned HTTP ${response.status}.`);
}

export async function notifyAndroidUser(
  userId: string,
  notification: { kind: string; title: string; body: string; propertyId?: string; url?: string },
) {
  const startedAt = performance.now();
  let outcome = "error";
  let attemptedDevices = 0;
  try {
    const rawCredentials = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    if (!rawCredentials) {
      outcome = "not_configured";
      return;
    }

    const credentials = serviceAccountSchema.parse(JSON.parse(rawCredentials));
    const devices = await db.androidPushToken.findMany({
      where: { userId },
      select: { token: true },
    });
    if (devices.length === 0) {
      outcome = "no_devices";
      return;
    }

    const auth = new JWT({
      email: credentials.client_email,
      key: credentials.private_key,
      scopes: [FCM_SCOPE],
    });
    const { token: accessToken } = await auth.getAccessToken();
    if (!accessToken) throw new Error("Firebase did not return an access token.");

    attemptedDevices = devices.length;
    const results = await Promise.allSettled(
      devices.map(({ token }) => sendToDevice(token, credentials.project_id, accessToken, notification)),
    );
    const failures = results.filter((result) => result.status === "rejected").length;
    outcome = failures === 0 ? "success" : failures === devices.length ? "error" : "partial";
    if (failures > 0) throw new Error(`Firebase Cloud Messaging failed for ${failures} device(s).`);
  } catch (error) {
    outcome = "error";
    console.error("Android push dispatch failed.", {
      kind: notification.kind,
      outcome,
      error: error instanceof Error ? error.message : "Unknown error",
    });
  } finally {
    metric("push.fcm.user_dispatches", 1, { kind: notification.kind, outcome });
    metric("push.fcm.user_devices", attemptedDevices, { kind: notification.kind, outcome });
    metric("push.fcm.user_dispatch.duration_ms", performance.now() - startedAt, {
      kind: notification.kind,
      outcome,
    });
  }
}

export async function notifySavedSearchMatches(propertyId: string) {
  const startedAt = performance.now();
  let outcome = "success";
  let attemptedDevices = 0;
  try {
    const rawCredentials = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    if (!rawCredentials) {
      outcome = "not_configured";
      return;
    }

    const credentials = serviceAccountSchema.parse(JSON.parse(rawCredentials));
    const property = await db.property.findFirst({
      where: { id: propertyId, availabilityStatus: "available" },
      select: propertyNotificationFields,
    });
    if (!property) return;

    const savedSearches = await db.savedSearch.findMany({
      where: { user: { role: "tenant", androidPushTokens: { some: {} } } },
      select: { userId: true, query: true },
    });
    const matchedUserIds = new Set(
      savedSearches
        .filter(({ query }) => matchesSavedSearch(property, query))
        .map(({ userId }) => userId),
    );
    if (matchedUserIds.size === 0) return;

    const devices = await db.androidPushToken.findMany({
      where: { userId: { in: [...matchedUserIds] } },
      select: { token: true },
    });
    if (devices.length === 0) return;

    const auth = new JWT({
      email: credentials.client_email,
      key: credentials.private_key,
      scopes: [FCM_SCOPE],
    });
    const { token: accessToken } = await auth.getAccessToken();
    if (!accessToken) throw new Error("Firebase did not return an access token.");

    const notification = {
      kind: "saved_search_match",
      title: "A new rental matches your search",
      body: `${property.title} in ${property.city} · Rs ${property.monthlyRent.toLocaleString("en-PK")}/month`,
      propertyId: property.id,
    };

    let failedDevices = 0;
    for (let index = 0; index < devices.length; index += 50) {
      const batch = devices.slice(index, index + 50);
      attemptedDevices += batch.length;
      const results = await Promise.allSettled(
        batch.map(({ token }) => sendToDevice(token, credentials.project_id, accessToken, notification)),
      );
      failedDevices += results.filter((result) => result.status === "rejected").length;
    }
    if (failedDevices > 0) {
      outcome = "error";
      throw new Error(`Firebase Cloud Messaging failed for ${failedDevices} device(s).`);
    }
  } catch (error) {
    outcome = "error";
    throw error;
  } finally {
    metric("push.fcm.dispatches", 1, { outcome });
    metric("push.fcm.devices", attemptedDevices, { outcome });
    metric("push.fcm.dispatch.duration_ms", performance.now() - startedAt, { outcome });
  }
}
