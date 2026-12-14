import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { decrypt, encrypt } from "../crypto.ts";
import type { Bucket, Storage } from "./types.ts";

// Deliberately outside /public: nothing here is reachable by URL on its own.
const ROOT = path.join(process.cwd(), "storage");

function resolve(bucket: Bucket, key: string) {
  const base = path.join(ROOT, bucket);
  const full = path.resolve(base, key);
  if (!full.startsWith(base + path.sep)) throw new Error("Invalid storage key");
  return full;
}

/** Disk storage. Private files are encrypted at rest. */
export const localStorage: Storage = {
  async put(bucket, key, data) {
    const file = resolve(bucket, key);
    await mkdir(path.dirname(file), { recursive: true, mode: 0o700 });
    await writeFile(file, bucket === "private" ? encrypt(data) : data, { mode: 0o600 });
  },
  async get(bucket, key) {
    const data = await readFile(resolve(bucket, key));
    return bucket === "private" ? decrypt(data) : data;
  },
  async remove(bucket, key) {
    await rm(resolve(bucket, key), { force: true });
  },
  async presign() {
    return null;
  },
};
