export type Bucket = "private" | "public";

export interface Storage {
  put(bucket: Bucket, key: string, data: Buffer, mimeType: string): Promise<void>;
  get(bucket: Bucket, key: string): Promise<Buffer>;
  remove(bucket: Bucket, key: string): Promise<void>;
  /**
   * A short-lived link to a private object, or null if the app has to stream
   * the file itself (local disk).
   */
  presign(key: string, expiresInSeconds: number): Promise<string | null>;
}
