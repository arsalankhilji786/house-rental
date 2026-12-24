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
  const user = await requireUser("home_owner", "agent");
  await rateLimit(`property-update:${user.id}`, 30, 60_000);
  return update(user, uuid(id), await readJson(req, propertySchema));
});

export const DELETE = route<{ id: string }>(async (_req, { id }) => {
  const user = await requireUser("home_owner", "agent", "admin");
  await remove(user, uuid(id));
});
