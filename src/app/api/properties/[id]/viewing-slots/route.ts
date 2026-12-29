import { metric } from "@vercel/functions";
import { requireUser } from "@/server/auth/guards";
import { getCurrentUser } from "@/server/auth/session";
import { readJson, route, uuid } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { createSlot, listAvailableSlots, listSlotsForLister } from "@/server/services/viewing.service";
import { viewingSlotSchema } from "@/server/validation/schemas";

export const GET = route<{ id: string }>(async (_req, { id }) => {
  const startedAt = performance.now();
  let outcome = "error";
  try {
    const propertyId = uuid(id);
    const user = await getCurrentUser();
    const items = user?.role === "home_owner" || user?.role === "agent"
      ? await listSlotsForLister(user, propertyId)
      : await listAvailableSlots(propertyId);
    outcome = "success";
    return { items };
  } finally {
    metric("viewing.slots.list", 1, { outcome });
    metric("viewing.slots.list.duration_ms", performance.now() - startedAt, { outcome });
  }
});

export const POST = route<{ id: string }>(async (req, { id }) => {
  const startedAt = performance.now();
  let outcome = "error";
  try {
    const user = await requireUser("home_owner", "agent");
    await rateLimit(`viewing-slots:${user.id}`, 60, 60 * 60 * 1000);
    const { startAt } = await readJson(req, viewingSlotSchema);
    const result = await createSlot(user, uuid(id), startAt);
    outcome = "success";
    return result;
  } finally {
    metric("viewing.slots.create", 1, { outcome });
    metric("viewing.slots.create.duration_ms", performance.now() - startedAt, { outcome });
  }
});
