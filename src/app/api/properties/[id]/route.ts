import { metric } from "@vercel/functions";
import { requireUser } from "@/server/auth/guards";
import { getCurrentUser } from "@/server/auth/session";
import { readJson, route, uuid } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { getDetail, remove, update } from "@/server/services/property.service";
import { propertySchema } from "@/server/validation/schemas";

export const GET = route<{ id: string }>(async (_req, { id }) =>
  getDetail(uuid(id), await getCurrentUser()),
);

export const PATCH = route<{ id: string }>(async (req, { id }) => {
  const startedAt = performance.now();
  let outcome = "error";
  try {
    const user = await requireUser("home_owner", "agent");
    await rateLimit(`property-update:${user.id}`, 30, 60_000);
    const result = await update(user, uuid(id), await readJson(req, propertySchema));
    outcome = "success";
    return result;
  } finally {
    metric("properties.update", 1, { outcome });
    metric("properties.update.duration_ms", performance.now() - startedAt, { outcome });
  }
});

export const DELETE = route<{ id: string }>(async (_req, { id }) => {
  const user = await requireUser("home_owner", "agent", "admin");
  await remove(user, uuid(id));
});
