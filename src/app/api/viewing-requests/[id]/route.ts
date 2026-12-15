import { after } from "next/server";
import { requireUser } from "@/server/auth/guards";
import { readJson, route, uuid } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { respondToViewing } from "@/server/services/viewing.service";
import { sendPushNotification } from "@/server/services/push.service";
import { viewingDecisionSchema } from "@/server/validation/schemas";

export const PATCH = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUser("home_owner", "agent");
  await rateLimit(`viewing-decision:${user.id}`, 100, 60 * 60 * 1000);
  const { decision } = await readJson(req, viewingDecisionSchema);
  const response = await respondToViewing(user, uuid(id), decision);
  after(() => sendPushNotification(response.recipientId, {
    kind: "viewing_response",
    title: decision === "confirm" ? "Viewing confirmed" : "Viewing declined",
    body: `Your request to view ${response.propertyTitle} was ${decision === "confirm" ? "confirmed" : "declined"}.`,
    url: "/dashboard/viewings",
  }));
});
