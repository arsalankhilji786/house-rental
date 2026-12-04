import { requireUser } from "@/server/auth/guards";
import { readJson, route, uuid } from "@/server/http";
import { reviewDocument } from "@/server/services/verification.service";
import { reviewSchema } from "@/server/validation/schemas";

export const PATCH = route<{ id: string }>(async (req, { id }) => {
  const admin = await requireUser("admin");
  return reviewDocument(admin, uuid(id), await readJson(req, reviewSchema));
});
