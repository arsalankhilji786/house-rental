import { after } from "next/server";
import { requireUser } from "@/server/auth/guards";
import { readJson, route, uuid } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { reply } from "@/server/services/inquiry.service";
import { sendPushNotification } from "@/server/services/push.service";
import { replySchema } from "@/server/validation/schemas";

export const POST = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUser("tenant", "home_owner", "agent");
  await rateLimit(`reply:${user.id}`, 60, 60 * 60 * 1000);
  const { message } = await readJson(req, replySchema);
  const response = await reply(user, uuid(id), message);
  after(() => sendPushNotification(response.recipientId, {
    kind: "reply",
    title: "New message",
    body: `There is a new reply about ${response.propertyTitle}.`,
    url: "/dashboard/inquiries",
  }));
});
