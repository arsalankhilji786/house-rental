import { env } from "../env.ts";
import { localStorage } from "./local.ts";
import { s3Storage } from "./s3.ts";
import type { Storage } from "./types.ts";

export const storage = (): Storage => (env.storageDriver === "s3" ? s3Storage : localStorage);
