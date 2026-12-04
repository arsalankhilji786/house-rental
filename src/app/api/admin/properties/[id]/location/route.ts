import { requireUser } from "@/server/auth/guards";
import { readJson, route, uuid } from "@/server/http";
import { reviewPropertyLocation } from "@/server/services/verification.service";
import { propertyLocationReviewSchema } from "@/server/validation/schemas";

export const PATCH = route<{ id: string }>(async (req, { id }) => {
  const admin = await requireUser("admin");
  return reviewPropertyLocation(
    admin,
    uuid(id),
    await readJson(req, propertyLocationReviewSchema),
  );
});
