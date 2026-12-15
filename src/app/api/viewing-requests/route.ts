import { after } from "next/server";
import { requireUser } from "@/server/auth/guards";
import { readJson, route } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { requestViewing } from "@/server/services/viewing.service";
import { sendPushNotification } from "@/server/services/push.service";
import { viewingRequestSchema } from "@/server/validation/schemas";

export const POST = route(async (req) => {
  const user = await requireUser("tenant");
  await rateLimit(`viewing-request:${user.id}`, 10, 24 * 60 * 60 * 1000);
  const { slotId, message } = await readJson(req, viewingRequestSchema);
  const request = await requestViewing(user, slotId, message);
  after(() => sendPushNotification(request.recipientId, {
    kind: "viewing_request",
    title: "New viewing request",
    body: `Someone requested to view ${request.propertyTitle}.`,
    url: "/dashboard/viewings",
  }));
  return { id: request.id };
});
