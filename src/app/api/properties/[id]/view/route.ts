import { z } from "zod";
import { db } from "@/server/db";
import { clientIp, route, readJson, uuid } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";

export const POST = route<{ id: string }>(async (req, { id }) => {
  const propertyId = uuid(id);
  const { sessionId } = await readJson(req, z.object({
    sessionId: z.string().min(8).max(64),
  }));

  const ip = clientIp(req) ?? sessionId.slice(0, 16);
  await rateLimit(`view:${ip}:${propertyId}`, 5, 60_000);

  // Deduplicate: same session + same property within the same calendar day = 1 view
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const existing = await db.propertyView.findFirst({
    where: { propertyId, viewerSessionId: sessionId, createdAt: { gte: startOfDay } },
    select: { id: true },
  });

  if (!existing) {
    await db.propertyView.create({
      data: { propertyId, viewerSessionId: sessionId, source: "web" },
    });
  }
});
