import { requireUser } from "@/server/auth/guards";
import { route, uuid } from "@/server/http";
import { removeFavorite } from "@/server/services/saved-rentals.service";

export const DELETE = route<{ propertyId: string }>(async (_req, { propertyId }) => {
  const user = await requireUser("tenant");
  await removeFavorite(user.id, uuid(propertyId));
});
