import { requireUser } from "@/server/auth/guards";
import { route } from "@/server/http";
import { listMine } from "@/server/services/property.service";

export const GET = route(async () => {
  const user = await requireUser("home_owner", "agent");
  return { items: await listMine(user.id) };
});
