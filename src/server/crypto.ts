import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { env } from "./env.ts";

export const randomToken = () => randomBytes(32).toString("base64url");

export const sha256 = (data: string | Buffer) => createHash("sha256").update(data).digest("hex");

/** AES-256-GCM. Output layout: 12-byte IV, 16-byte auth tag, ciphertext. */
export function encrypt(plain: Buffer): Buffer {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", env.encryptionKey, iv);
  const body = Buffer.concat([cipher.update(plain), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]);
}

export function decrypt(blob: Buffer): Buffer {
  const decipher = createDecipheriv("aes-256-gcm", env.encryptionKey, blob.subarray(0, 12));
  decipher.setAuthTag(blob.subarray(12, 28));
  return Buffer.concat([decipher.update(blob.subarray(28)), decipher.final()]);
}

export const encryptText = (text: string) => encrypt(Buffer.from(text, "utf8")).toString("base64");
export const decryptText = (text: string) => decrypt(Buffer.from(text, "base64")).toString("utf8");

export const sign = (payload: string) =>
  createHmac("sha256", env.signingSecret).update(payload).digest("base64url");

export function verifySignature(payload: string, signature: string): boolean {
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
