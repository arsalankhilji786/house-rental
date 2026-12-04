import assert from "node:assert/strict";
import { test } from "node:test";
import { env } from "../src/server/env.ts";

function withEnv(values: Record<string, string | undefined>, run: () => void) {
  const previous = Object.fromEntries(Object.keys(values).map((key) => [key, process.env[key]]));
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  try {
    run();
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

test("production requires a public HTTPS APP_URL", () => {
  withEnv({ NODE_ENV: "production", APP_URL: undefined }, () => {
    assert.throws(() => env.appUrl, /APP_URL must be set/);
  });
  withEnv({ NODE_ENV: "production", APP_URL: "http://example.test" }, () => {
    assert.throws(() => env.appUrl, /must use HTTPS/);
  });
  withEnv({ NODE_ENV: "production", APP_URL: "https://example.test" }, () => {
    assert.equal(env.appUrl.origin, "https://example.test");
  });
});

test("invalid storage and proxy settings fail instead of silently falling back", () => {
  withEnv({ STORAGE_DRIVER: "s33" }, () => {
    assert.throws(() => env.storageDriver, /STORAGE_DRIVER/);
  });
  withEnv({ TRUST_PROXY: "yes" }, () => {
    assert.throws(() => env.trustProxy, /TRUST_PROXY/);
  });
  withEnv({ STORAGE_DRIVER: "s3", TRUST_PROXY: "true" }, () => {
    assert.equal(env.storageDriver, "s3");
    assert.equal(env.trustProxy, true);
  });
});
