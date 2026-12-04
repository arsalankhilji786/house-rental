import { requireUser } from "@/server/auth/guards";
import { readJson, route } from "@/server/http";
import { create, search } from "@/server/services/property.service";
import { propertySchema, searchSchema } from "@/server/validation/schemas";

/** Public search. Example: /api/properties?city=Karachi&lister=owner&maxRent=90000 */
export const GET = route(async (req) => {
  const query = req.nextUrl.searchParams;
  const filters = searchSchema.parse({
    ...Object.fromEntries(query),
    amenities: query.getAll("amenities"),
  });
  return search(filters);
});

export const POST = route(async (req) => {
  const user = await requireUser("home_owner", "agent");
  return create(user, await readJson(req, propertySchema));
});
