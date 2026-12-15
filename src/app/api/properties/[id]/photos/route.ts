import { metric } from "@vercel/functions";
import { z } from "zod";
import { MAX_UPLOAD_BYTES } from "@/lib/constants";
import { requireUser } from "@/server/auth/guards";
import { readJson, readUpload, route, uuid } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { addPhoto, removePhoto } from "@/server/services/property.service";

export const POST = route<{ id: string }>(async (req, { id }) => {
  const startedAt = performance.now();
  try {
    const user = await requireUser("home_owner", "agent", "admin");
    await rateLimit(`upload-photo:${user.id}`, 120, 60 * 60 * 1000);
    const form = await readUpload(req, MAX_UPLOAD_BYTES);
    const result = await addPhoto(user, uuid(id), form.get("file"));
    metric("properties.photos.uploaded", 1, { outcome: "success" });
    return result;
  } catch (error) {
    metric("properties.photos.uploaded", 1, { outcome: "error" });
    throw error;
  } finally {
    metric("properties.photos.upload.duration_ms", performance.now() - startedAt);
  }
});

export const DELETE = route<{ id: string }>(async (req, { id }) => {
  const startedAt = performance.now();
  try {
    const user = await requireUser("home_owner", "agent", "admin");
    const { key } = await readJson(req, z.object({ key: z.string().max(200) }));
    await removePhoto(user, uuid(id), key);
    metric("properties.photos.removed", 1, { outcome: "success" });
  } catch (error) {
    metric("properties.photos.removed", 1, { outcome: "error" });
    throw error;
  } finally {
    metric("properties.photos.remove.duration_ms", performance.now() - startedAt);
  }
});
