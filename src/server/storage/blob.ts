import "server-only";
import { del, get, put } from "@vercel/blob";
import { metric } from "@vercel/functions";
import type { Bucket, Storage } from "./types.ts";

type Operation = "put" | "get" | "remove";

async function measure<T>(operation: Operation, run: () => Promise<T>): Promise<T> {
  const startedAt = performance.now();
  try {
    const result = await run();
    metric("storage.operation", 1, {
      provider: "vercel_blob",
      operation,
      outcome: "success",
    });
    return result;
  } catch (error) {
    metric("storage.operation", 1, {
      provider: "vercel_blob",
      operation,
      outcome: "error",
    });
    throw error;
  } finally {
    metric("storage.operation_duration_ms", performance.now() - startedAt, {
      provider: "vercel_blob",
      operation,
    });
  }
}

const pathname = (bucket: Bucket, key: string) => `${bucket}/${key}`;

export const blobStorage: Storage = {
  async put(bucket, key, data, mimeType) {
    await measure("put", async () => {
      await put(pathname(bucket, key), data, {
        access: "private",
        contentType: mimeType,
        allowOverwrite: true,
      });
    });
  },
  async get(bucket, key) {
    return measure("get", async () => {
      const blob = await get(pathname(bucket, key), { access: "private" });
      if (blob?.statusCode !== 200 || !blob.stream) {
        throw new Error("Blob not found.");
      }
      return Buffer.from(await new Response(blob.stream).arrayBuffer());
    });
  },
  async remove(bucket, key) {
    await measure("remove", () => del(pathname(bucket, key)));
  },
  async presign() {
    return null;
  },
};
