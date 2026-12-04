import { requireUser } from "@/server/auth/guards";
import { readJson, route } from "@/server/http";
import { list, send } from "@/server/services/inquiry.service";
import { inquirySchema } from "@/server/validation/schemas";

export const GET = route(async () => {
  const user = await requireUser("tenant", "home_owner", "agent");
  return { items: await list(user) };
});

export const POST = route(async (req) => {
  const user = await requireUser("tenant");
  return send(user, await readJson(req, inquirySchema));
});
