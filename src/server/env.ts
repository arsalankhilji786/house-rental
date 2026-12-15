/** Reads settings lazily, so `next build` works without secrets. */
function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}. See .env.example.`);
  return value;
}

function secretKey(name: string): Buffer {
  const key = Buffer.from(required(name), "base64");
  if (key.length !== 32) throw new Error(`${name} must be 32 random bytes, base64 encoded.`);
  return key;
}

function appUrl(): URL {
  const value = process.env.APP_URL;
  if (!value) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("APP_URL must be set to the public HTTPS address in production.");
    }
    return new URL("http://localhost:3000");
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("APP_URL must be an absolute HTTP or HTTPS URL.");
  }
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) {
    throw new Error("APP_URL must be an absolute HTTP or HTTPS URL without embedded credentials.");
  }
  if (process.env.NODE_ENV === "production" && url.protocol !== "https:") {
    throw new Error("APP_URL must use HTTPS in production.");
  }
  return url;
}

export const env = {
  get databaseUrl() { return process.env.DATABASE_URL_POOLED || required("DATABASE_URL"); },
  get appUrl() { return appUrl(); },
  get signingSecret() { return secretKey("FILE_SIGNING_SECRET"); },
  get encryptionKey() { return secretKey("DATA_ENCRYPTION_KEY"); },
  get storageDriver() {
    const driver = process.env.STORAGE_DRIVER ?? "local";
    if (driver !== "local" && driver !== "s3" && driver !== "blob") {
      throw new Error('STORAGE_DRIVER must be "local", "s3", or "blob".');
    }
    return driver;
  },
  get s3Bucket() { return required("S3_BUCKET"); },
  get s3Region() { return process.env.S3_REGION || "us-east-1"; },
  get s3Endpoint() { return process.env.S3_ENDPOINT || undefined; },
  get pushVapidPublicKey() { return required("NEXT_PUBLIC_VAPID_PUBLIC_KEY"); },
  get pushVapidPrivateKey() { return required("VAPID_PRIVATE_KEY"); },
  get pushVapidSubject() { return required("VAPID_SUBJECT"); },
  get trustProxy() {
    const trust = process.env.TRUST_PROXY ?? "false";
    if (trust !== "true" && trust !== "false") {
      throw new Error('TRUST_PROXY must be either "true" or "false".');
    }
    return trust === "true";
  },
};
