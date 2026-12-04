import { requireUser } from "@/server/auth/guards";
import { route } from "@/server/http";
import { getReviewQueue } from "@/server/services/verification.service";

export const GET = route(async () => {
  await requireUser("admin");
  return { applicants: await getReviewQueue() };
});
