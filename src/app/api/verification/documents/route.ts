import { isListerRole, MAX_UPLOAD_BYTES } from "@/lib/constants";
import { requireUser } from "@/server/auth/guards";
import { forbidden } from "@/server/errors";
import { readUpload, route } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { getOverview, submitDocument } from "@/server/services/verification.service";
import { documentSchema } from "@/server/validation/schemas";

export const GET = route(async () => {
  const user = await requireUser("home_owner", "agent");
  if (!isListerRole(user.role)) throw forbidden();
  return { status: user.verificationStatus, ...(await getOverview(user.id, user.role)) };
});

export const POST = route(async (req) => {
  const user = await requireUser("home_owner", "agent");
  await rateLimit(`upload-doc:${user.id}`, 20, 60 * 60 * 1000);
  const form = await readUpload(req, MAX_UPLOAD_BYTES);
  const input = documentSchema.parse({
    documentType: form.get("documentType"),
    documentNumber: form.get("documentNumber") ?? undefined,
    propertyId: form.get("propertyId") ?? undefined,
  });
  return { document: await submitDocument(user, input, form.get("file")) };
});
