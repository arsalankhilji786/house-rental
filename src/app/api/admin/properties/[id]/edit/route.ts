import { metric } from "@vercel/functions";
import { requireUser } from "@/server/auth/guards";
import { readJson, route, uuid } from "@/server/http";
import { updateAsAdmin } from "@/server/services/property.service";
import { propertySchema } from "@/server/validation/schemas";

export const PATCH = route<{ id: string }>(async (req, { id }) => {
  const startedAt = performance.now();
  try {
    const admin = await requireUser("admin");
    const result = await updateAsAdmin(admin, uuid(id), await readJson(req, propertySchema));
    metric("admin.listings.updated", 1, { outcome: "success" });
    return result;
  } catch (error) {
    metric("admin.listings.updated", 1, { outcome: "error" });
    throw error;
  } finally {
    metric("admin.listings.update.duration_ms", performance.now() - startedAt);
  }
});
