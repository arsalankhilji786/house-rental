import { requireUser } from "@/server/auth/guards";
import { readJson, route, uuid } from "@/server/http";
import { setAvailability } from "@/server/services/property.service";
import { availabilitySchema } from "@/server/validation/schemas";

export const PATCH = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUser("home_owner", "agent");
  const { availabilityStatus } = await readJson(req, availabilitySchema);
  return setAvailability(user, uuid(id), availabilityStatus);
});
