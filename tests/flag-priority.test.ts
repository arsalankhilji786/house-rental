import assert from "node:assert/strict";
import { test } from "node:test";
import { flagPriorityScore, FLAG_REASON_WEIGHTS } from "../src/lib/flag-priority.ts";

test("scam_or_fraud with 1 reporter outranks already_rented with 5 reporters", () => {
  const fraud = flagPriorityScore("scam_or_fraud", 1);
  const rented = flagPriorityScore("already_rented", 5);
  assert.ok(fraud > rented, `scam_or_fraud (${fraud}) should rank above already_rented (${rented})`);
});

test("fake_listing outranks wrong_lister_type at equal reporter counts", () => {
  const fake = flagPriorityScore("fake_listing", 2);
  const wrong = flagPriorityScore("wrong_lister_type", 2);
  assert.ok(fake > wrong, `fake_listing (${fake}) should rank above wrong_lister_type (${wrong})`);
});

test("more reporters increases score for the same reason", () => {
  const low = flagPriorityScore("fake_listing", 1);
  const high = flagPriorityScore("fake_listing", 4);
  assert.ok(high > low, `4 reporters (${high}) should rank above 1 reporter (${low})`);
});

test("reporter count contribution is capped at 5", () => {
  const capped = flagPriorityScore("other", 5);
  const excess = flagPriorityScore("other", 100);
  assert.equal(capped, excess, "scores beyond 5 reporters should be equal");
});

test("unknown reason falls back to weight 1 (same as 'other')", () => {
  const other = flagPriorityScore("other", 1);
  const unknown = flagPriorityScore("reason_that_does_not_exist", 1);
  assert.equal(other, unknown, "unknown reason should use fallback weight 1");
});

test("all defined reasons have a positive weight", () => {
  for (const [reason, weight] of Object.entries(FLAG_REASON_WEIGHTS)) {
    assert.ok(weight > 0, `reason "${reason}" has non-positive weight ${weight}`);
  }
});

test("score is always a positive integer", () => {
  for (const reason of Object.keys(FLAG_REASON_WEIGHTS)) {
    for (const count of [1, 2, 5, 10]) {
      const score = flagPriorityScore(reason, count);
      assert.ok(Number.isInteger(score) && score > 0, `score for (${reason}, ${count}) should be a positive integer, got ${score}`);
    }
  }
});
