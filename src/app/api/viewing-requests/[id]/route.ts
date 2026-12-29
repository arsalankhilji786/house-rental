import { after } from "next/server";
import { metric } from "@vercel/functions";
import { requireUser } from "@/server/auth/guards";
import { readJson, route, uuid } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { cancelViewingRequest, respondToViewing } from "@/server/services/viewing.service";
import { sendPushNotification } from "@/server/services/push.service";
import { viewingDecisionSchema } from "@/server/validation/schemas";

export const PATCH = route<{ id: string }>(async (req, { id }) => {
  const startedAt = performance.now();
  let outcome = "error";
  try {
    const user = await requireUser("home_owner", "agent");
    await rateLimit(`viewing-decision:${user.id}`, 100, 60 * 60 * 1000);
    const { decision } = await readJson(req, viewingDecisionSchema);
    const response = await respondToViewing(user, uuid(id), decision);
    after(() => sendPushNotification(response.recipientId, {
      kind: "viewing_response",
      title: decision === "confirm" ? "Viewing confirmed" : "Viewing declined",
      body: `Your request to view ${response.propertyTitle} was ${decision === "confirm" ? "confirmed" : "declined"}.`,
      url: "/dashboard/viewings",
      propertyId: response.propertyId,
    }));
    outcome = "success";
  } finally {
    metric("viewing.requests.decide", 1, { outcome });
    metric("viewing.requests.decide.duration_ms", performance.now() - startedAt, { outcome });
  }
});

export const DELETE = route<{ id: string }>(async (_req, { id }) => {
  const startedAt = performance.now();
  let outcome = "error";
  try {
    const user = await requireUser("tenant");
    await rateLimit(`viewing-cancel:${user.id}`, 10, 60 * 60 * 1000);
    const response = await cancelViewingRequest(user, uuid(id));
    after(() => sendPushNotification(response.recipientId, {
      kind: "viewing_response",
      title: "Viewing cancelled",
      body: `A tenant cancelled their viewing request for ${response.propertyTitle}.`,
      url: "/dashboard/viewings",
      propertyId: response.propertyId,
    }));
    outcome = "success";
    return { ok: true };
  } finally {
    metric("viewing.requests.cancel", 1, { outcome });
    metric("viewing.requests.cancel.duration_ms", performance.now() - startedAt, { outcome });
  }
});
