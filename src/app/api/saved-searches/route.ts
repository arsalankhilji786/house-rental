import { requireUser } from "@/server/auth/guards";
import { readJson, route } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { listSavedSearches, saveSearch } from "@/server/services/saved-rentals.service";
import { savedSearchSchema } from "@/server/validation/schemas";

export const GET = route(async () => {
  const user = await requireUser("tenant");
  return { items: await listSavedSearches(user) };
});

export const POST = route(async (req) => {
  const user = await requireUser("tenant");
  await rateLimit(`saved-search:${user.id}`, 20, 60 * 60 * 1000);
  const { query } = await readJson(req, savedSearchSchema);
  return saveSearch(user.id, query);
});
