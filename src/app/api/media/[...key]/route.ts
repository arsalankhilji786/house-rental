import { metric } from "@vercel/functions";
import { notFound } from "@/server/errors";
import { route } from "@/server/http";
import { storage } from "@/server/storage";

// Listing photos only. The pattern makes private keys impossible to request.
const PHOTO_KEY = /^properties\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/;

export const GET = route<{ key: string[] }>(async (_req, { key }) => {
  const startedAt = performance.now();
  try {
    const path = key.join("/");
    if (!PHOTO_KEY.test(path)) throw notFound();
    const data = await storage()
      .get("public", path)
      .catch(() => {
        throw notFound();
      });
    metric("properties.photos.served", 1, { outcome: "success" });
    return new Response(new Uint8Array(data), {
      headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable" },
    });
  } catch (error) {
    metric("properties.photos.served", 1, { outcome: "error" });
    throw error;
  } finally {
    metric("properties.photos.serve.duration_ms", performance.now() - startedAt);
  }
});
