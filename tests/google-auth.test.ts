import assert from "node:assert/strict";
import { test } from "node:test";
import { googleSignupSchema } from "../src/server/validation/schemas.ts";

test("Google onboarding accepts a renter and normalizes their phone number", () => {
  const result = googleSignupSchema.parse({
    role: "tenant",
    fullName: "  Sana Ali  ",
    phone: "0300 1234567",
  });

  assert.deepEqual(result, {
    role: "tenant",
    fullName: "Sana Ali",
    phone: "+923001234567",
    agencyName: null,
  });
});

test("Google onboarding rejects admin roles and invalid phone numbers", () => {
  const profile = { fullName: "Sana Ali", phone: "0300 1234567" };

  assert.equal(googleSignupSchema.safeParse({ ...profile, role: "admin" }).success, false);
  assert.equal(googleSignupSchema.safeParse({ ...profile, role: "tenant", phone: "not a phone" }).success, false);
});

test("only agents can provide an agency name during Google onboarding", () => {
  const profile = { fullName: "Sana Ali", phone: "0300 1234567", agencyName: "Sana Properties" };

  assert.equal(googleSignupSchema.safeParse({ ...profile, role: "tenant" }).success, false);
  assert.equal(googleSignupSchema.safeParse({ ...profile, role: "agent" }).success, true);
});
