import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "../env.ts";
import type { Bucket, Storage } from "./types.ts";

let client: S3Client | undefined;
const s3 = () =>
  (client ??= new S3Client({
    region: env.s3Region,
    endpoint: env.s3Endpoint,
    forcePathStyle: Boolean(env.s3Endpoint),
  }));

// One bucket with "Block all public access" on. Prefixes separate the two kinds.
const objectKey = (bucket: Bucket, key: string) => `${bucket}/${key}`;

export const s3Storage: Storage = {
  async put(bucket, key, data, mimeType) {
    await s3().send(
      new PutObjectCommand({
        Bucket: env.s3Bucket,
        Key: objectKey(bucket, key),
        Body: data,
        ContentType: mimeType,
        ServerSideEncryption: "AES256",
      }),
    );
  },
  async get(bucket, key) {
    const result = await s3().send(
      new GetObjectCommand({ Bucket: env.s3Bucket, Key: objectKey(bucket, key) }),
    );
    return Buffer.from(await result.Body!.transformToByteArray());
  },
  async remove(bucket, key) {
    await s3().send(new DeleteObjectCommand({ Bucket: env.s3Bucket, Key: objectKey(bucket, key) }));
  },
  async presign(key, expiresIn) {
    return getSignedUrl(
      s3(),
      new GetObjectCommand({
        Bucket: env.s3Bucket,
        Key: objectKey("private", key),
        ResponseContentDisposition: "inline",
        ResponseCacheControl: "private, no-store",
      }),
      { expiresIn },
    );
  },
};
