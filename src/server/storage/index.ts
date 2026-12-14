import { env } from "../env.ts";
import { blobStorage } from "./blob.ts";
import { localStorage } from "./local.ts";
import { s3Storage } from "./s3.ts";
import type { Storage } from "./types.ts";

export const storage = (): Storage => {
  switch (env.storageDriver) {
    case "blob":
      return blobStorage;
    case "s3":
      return s3Storage;
    default:
      return localStorage;
  }
};
