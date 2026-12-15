import assert from "node:assert/strict";
import { test } from "node:test";
import { searchHref } from "../src/components/SearchFilters.tsx";
import { searchSchema } from "../src/server/validation/schemas.ts";

const filters = searchSchema.parse({});

test("property search links preserve their page destination", () => {
  assert.equal(searchHref(filters, { city: "Karachi" }, "/explore"), "/explore?city=Karachi");
  assert.equal(searchHref(filters, { city: "Karachi" }), "/?city=Karachi");
  assert.equal(searchHref(filters, {}, "/explore"), "/explore");
});
