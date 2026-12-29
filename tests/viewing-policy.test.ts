import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { canCancelViewingAt } from "../src/lib/viewing-policy.ts";

describe("viewing cancellation policy", () => {
  const now = new Date("2026-12-29T12:00:00.000Z");

  test("allows cancellation exactly 24 hours before the slot", () => {
    const startAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    assert.equal(canCancelViewingAt(startAt, now), true);
  });

  test("rejects cancellation inside the 24-hour window", () => {
    const startAt = new Date(now.getTime() + 24 * 60 * 60 * 1000 - 1);

    assert.equal(canCancelViewingAt(startAt, now), false);
  });

  test("rejects cancellation after the slot has started", () => {
    const startAt = new Date(now.getTime() - 1);

    assert.equal(canCancelViewingAt(startAt, now), false);
  });
});
