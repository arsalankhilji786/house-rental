import { z } from "zod";
import { MAX_UPLOAD_BYTES } from "@/lib/constants";
import { requireUser } from "@/server/auth/guards";
import { readJson, readUpload, route, uuid } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { addPhoto, removePhoto } from "@/server/services/property.service";

export const POST = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUser("home_owner", "agent");
  await rateLimit(`upload-photo:${user.id}`, 120, 60 * 60 * 1000);
  const form = await readUpload(req, MAX_UPLOAD_BYTES);
  return addPhoto(user, uuid(id), form.get("file"));
});

export const DELETE = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUser("home_owner", "agent");
  const { key } = await readJson(req, z.object({ key: z.string().max(200) }));
  await removePhoto(user, uuid(id), key);
});
