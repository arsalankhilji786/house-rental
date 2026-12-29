import { after } from "next/server";
import { metric } from "@vercel/functions";
import { requireUser } from "@/server/auth/guards";
import { readJson, route } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { list, send } from "@/server/services/inquiry.service";
import { sendPushNotification } from "@/server/services/push.service";
import { inquirySchema } from "@/server/validation/schemas";

export const GET = route(async () => {
  const user = await requireUser("tenant", "home_owner", "agent");
  return { items: await list(user) };
});

export const POST = route(async (req) => {
  const startedAt = performance.now();
  let outcome = "error";
  try {
    const user = await requireUser("tenant");
    await rateLimit(`inquiry:${user.id}`, 20, 3_600_000);
    const inquiry = await send(user, await readJson(req, inquirySchema));
    after(() => sendPushNotification(inquiry.recipientId, {
      kind: "inquiry",
      title: "New rental inquiry",
      body: `Someone sent a message about ${inquiry.propertyTitle}.`,
      url: "/dashboard/inquiries",
      propertyId: inquiry.propertyId,
    }));
    outcome = "success";
    return { id: inquiry.id };
  } finally {
    metric("inquiries.create", 1, { outcome });
    metric("inquiries.create.duration_ms", performance.now() - startedAt, { outcome });
  }
});
