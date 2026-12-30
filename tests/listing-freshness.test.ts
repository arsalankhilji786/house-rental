import assert from "node:assert/strict";
import { test } from "node:test";
import { isPlaceholderListing, isSampleListing, needsAvailabilityConfirmation } from "../src/lib/listing-freshness.ts";

test("availability needs reconfirmation at 30 days, but not before", () => {
  const now = new Date("2026-12-14T12:00:00.000Z");
  assert.equal(needsAvailabilityConfirmation("2026-11-14T12:00:01.000Z", now), false);
  assert.equal(needsAvailabilityConfirmation("2026-11-14T12:00:00.000Z", now), true);
});

test("only explicitly prefixed category examples are sample listings", () => {
  assert.equal(isSampleListing("Sample - Family home"), true);
  assert.equal(isSampleListing("Family home"), false);
});

test("confirmed placeholder text is excluded without hiding ordinary listings", () => {
  assert.equal(
    isPlaceholderListing("120 Sq Ft Shop for Rent in test test, Islamabad", "test test, testt test asr"),
    true,
  );
  assert.equal(isPlaceholderListing("Family home", "Gulshan-e-Iqbal"), false);
});
