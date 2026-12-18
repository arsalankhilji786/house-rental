import { NextResponse } from "next/server";
import { requireUser } from "@/server/auth/guards";
import { clientIp, readJson, route } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { create, search } from "@/server/services/property.service";
import { propertySchema, searchSchema } from "@/server/validation/schemas";

/** Public search. Example: /api/properties?city=Karachi&lister=owner&maxRent=90000 */
export const GET = route(async (req) => {
  const ip = clientIp(req);
  if (ip) await rateLimit(`search:ip:${ip}`, 120, 60_000);
  const query = req.nextUrl.searchParams;
  const filters = searchSchema.parse({
    ...Object.fromEntries(query),
    amenities: query.getAll("amenities"),
  });
  const results = await search(filters);
  return NextResponse.json(results, {
    headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
  });
});

export const POST = route(async (req) => {
  const user = await requireUser("home_owner", "agent");
  await rateLimit(`create-property:${user.id}`, 20, 3_600_000);
  return create(user, await readJson(req, propertySchema));
});
