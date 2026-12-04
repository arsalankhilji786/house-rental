import { requireUser } from "@/server/auth/guards";
import { route, uuid } from "@/server/http";
import { removeSavedSearch } from "@/server/services/saved-rentals.service";

export const DELETE = route<{ id: string }>(async (_req, { id }) => {
  const user = await requireUser("tenant");
  await removeSavedSearch(user.id, uuid(id));
});
