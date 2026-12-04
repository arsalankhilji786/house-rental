import assert from "node:assert/strict";
import { test } from "node:test";
import { propertySchema, searchSchema } from "../src/server/validation/schemas.ts";

const shop = {
  title: "Street-facing shop near a busy market",
  description: "Retail space near a busy market with easy access for customers.",
  propertyType: "shop",
  city: "Karachi",
  area: "Gulshan-e-Iqbal",
  address: "Shop 4, Main Road",
  monthlyRent: 55000,
  securityDeposit: 110000,
  advanceAmount: 55000,
  bedrooms: 0,
  bathrooms: 0,
  areaSqFt: 700,
  amenities: [],
};

test("rental categories can be searched and non-residential listings omit room counts", () => {
  const noRoomTypes = [
    "residential_plot", "commercial_plot", "agricultural_land", "industrial_plot",
    "office", "shop", "warehouse", "factory", "building", "other_commercial",
  ];

  for (const type of [
    "house", "apartment", "upper_portion", "lower_portion", "farm_house", "penthouse",
    "room", ...noRoomTypes,
  ]) {
    assert.equal(searchSchema.parse({ type }).type, type);
  }

  for (const type of noRoomTypes) {
    assert.equal(propertySchema.safeParse({ ...shop, propertyType: type }).success, true, type);
    assert.equal(
      propertySchema.safeParse({ ...shop, propertyType: type, bedrooms: 1 }).success,
      false,
      type,
    );
  }

  assert.equal(
    propertySchema.safeParse({ ...shop, propertyType: "room", bedrooms: 1, bathrooms: 1 }).success,
    true,
  );
});
