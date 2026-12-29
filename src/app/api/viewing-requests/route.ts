import { after } from "next/server";
import { metric } from "@vercel/functions";
import { requireUser } from "@/server/auth/guards";
import { readJson, route } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { listListerViewings, listTenantViewings, requestViewing } from "@/server/services/viewing.service";
import { sendPushNotification } from "@/server/services/push.service";
import { viewingRequestSchema } from "@/server/validation/schemas";

export const GET = route(async () => {
  const startedAt = performance.now();
  let outcome = "error";
  try {
    const user = await requireUser("tenant", "home_owner", "agent");
    const items = user.role === "tenant"
      ? await listTenantViewings(user)
      : await listListerViewings(user);
    outcome = "success";
    return { items };
  } finally {
    metric("viewing.requests.list", 1, { outcome });
    metric("viewing.requests.list.duration_ms", performance.now() - startedAt, { outcome });
  }
});

export const POST = route(async (req) => {
  const startedAt = performance.now();
  let outcome = "error";
  try {
    const user = await requireUser("tenant");
    await rateLimit(`viewing-request:${user.id}`, 10, 24 * 60 * 60 * 1000);
    const { slotId, message } = await readJson(req, viewingRequestSchema);
    const request = await requestViewing(user, slotId, message);
    after(() => sendPushNotification(request.recipientId, {
      kind: "viewing_request",
      title: "New viewing request",
      body: `Someone requested to view ${request.propertyTitle}.`,
      url: "/dashboard/viewings",
      propertyId: request.propertyId,
    }));
    outcome = "success";
    return { id: request.id };
  } finally {
    metric("viewing.requests.create", 1, { outcome });
    metric("viewing.requests.create.duration_ms", performance.now() - startedAt, { outcome });
  }
});
