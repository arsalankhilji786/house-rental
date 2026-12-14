import assert from "node:assert/strict";
import { test } from "node:test";
import { ApiError } from "../src/server/errors.ts";
import { MAX_JSON_BODY_BYTES, readJsonBody } from "../src/server/request-body.ts";

test("reads valid JSON within the request body limit", async () => {
  const request = new Request("http://localhost", {
    method: "POST",
    body: JSON.stringify({ message: "valid" }),
  });
  assert.deepEqual(await readJsonBody(request), { message: "valid" });
});

test("rejects oversized JSON streams before parsing them", async () => {
  const request = new Request("http://localhost", {
    method: "POST",
    body: JSON.stringify({ message: "x".repeat(MAX_JSON_BODY_BYTES) }),
  });
  await assert.rejects(readJsonBody(request), (error: unknown) =>
    error instanceof ApiError && error.status === 413,
  );
});

test("rejects an oversized declared body without reading it", async () => {
  const request = new Request("http://localhost", {
    method: "POST",
    headers: { "content-length": String(MAX_JSON_BODY_BYTES + 1) },
    body: "{}",
  });
  await assert.rejects(readJsonBody(request), (error: unknown) =>
    error instanceof ApiError && error.status === 413,
  );
});
