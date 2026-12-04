import { getCurrentUser } from "@/server/auth/session";
import { route } from "@/server/http";

export const GET = route(async () => ({ user: await getCurrentUser() }));
