import { requireUser } from "@/server/auth/guards";
import { readJson, route } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { listFavoriteIds, saveFavorite } from "@/server/services/saved-rentals.service";
import { favoriteSchema } from "@/server/validation/schemas";

export const GET = route(async () => {
  const user = await requireUser("tenant");
  return { ids: await listFavoriteIds(user.id) };
});

export const POST = route(async (req) => {
  const user = await requireUser("tenant");
  await rateLimit(`favorite:${user.id}`, 100, 60 * 60 * 1000);
  const { propertyId } = await readJson(req, favoriteSchema);
  await saveFavorite(user.id, propertyId);
  return { ok: true };
});
