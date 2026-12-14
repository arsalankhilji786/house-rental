import { randomBytes } from "node:crypto";
import { isPropertyType, type PropertyType } from "../src/lib/constants.ts";
import { hashPassword } from "../src/server/auth/password.ts";
import { createPrisma } from "../src/server/prisma.ts";

const PRODUCTION_URL = "https://house-rental-puce.vercel.app";
const LOCAL_SAMPLE_API_URL = "http://127.0.0.1:3000";
const SAMPLE_EMAIL = "sample-listings@house-rental.invalid";
const SAMPLE_USER_ID = "00000000-0000-4000-8000-000000000001";

type SourceListing = {
  id: string;
  title: string;
  propertyType: PropertyType;
  city: string;
  area: string;
  monthlyRent: number;
  securityDeposit: number;
  advanceAmount: number;
  bedrooms: number;
  bathrooms: number;
  areaSqFt: number;
};

const sampleTitle = (title: string) => title.startsWith("Sample - ") ? title : `Sample - ${title}`;

function isSourceListing(value: unknown): value is SourceListing {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const listing = value as Record<string, unknown>;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    typeof listing.id === "string" ? listing.id : "",
  )
    && typeof listing.title === "string"
    && typeof listing.propertyType === "string"
    && isPropertyType(listing.propertyType)
    && typeof listing.city === "string"
    && typeof listing.area === "string"
    && Number.isInteger(listing.monthlyRent)
    && Number.isInteger(listing.securityDeposit)
    && Number.isInteger(listing.advanceAmount)
    && Number.isInteger(listing.bedrooms)
    && Number.isInteger(listing.bathrooms)
    && Number.isInteger(listing.areaSqFt);
}

async function getLocalSampleListings(): Promise<SourceListing[]> {
  const pages = await Promise.all([1, 2].map(async (page) => {
    const url = new URL("/api/properties", LOCAL_SAMPLE_API_URL);
    url.searchParams.set("page", String(page));
    const response = await fetch(url, { cache: "no-store" });
    if (!response.ok) throw new Error(`Local sample API returned HTTP ${response.status}.`);
    const result: unknown = await response.json();
    if (
      typeof result !== "object" || result === null
      || !("items" in result) || !Array.isArray(result.items)
      || !("total" in result) || result.total !== 20
    ) {
      throw new Error("The local API did not return the expected 20 preview listings.");
    }
    const items: unknown[] = result.items;
    const validItems = items.filter(isSourceListing);
    if (validItems.length !== items.length) {
      throw new Error("The local API returned an invalid preview listing.");
    }
    return validItems;
  }));
  const listings = pages.flat();
  if (listings.length !== 20) {
    throw new Error("The local API response did not contain 20 valid sample listings.");
  }
  if (new Set(listings.map(({ id }) => id)).size !== 20) {
    throw new Error("The local API returned duplicate listing IDs.");
  }
  return listings;
}

async function main() {
  if (!process.argv.includes("--confirm-production")) {
    throw new Error("Pass --confirm-production to seed the production sample listings.");
  }
  if (process.env.APP_URL !== PRODUCTION_URL || process.env.STORAGE_DRIVER !== "blob") {
    throw new Error("Refusing to seed: expected the House Rentals production environment.");
  }

  const destination = createPrisma();

  try {
    const sourceListings = await getLocalSampleListings();
    if (sourceListings.some(({ title }) => sampleTitle(title).length > 140)) {
      throw new Error("A local preview title is too long to safely prefix as a sample.");
    }

    let publisher = await destination.user.findUnique({
      where: { email: SAMPLE_EMAIL },
      select: { id: true, isSystem: true },
    });
    if (publisher && (!publisher.isSystem || publisher.id !== SAMPLE_USER_ID)) {
      throw new Error("The reserved sample publisher email belongs to a non-system account.");
    }
    if (!publisher) {
      publisher = await destination.user.create({
        data: {
          id: SAMPLE_USER_ID,
          fullName: "House Rentals Sample Publisher",
          email: SAMPLE_EMAIL,
          phone: "+920000000000",
          passwordHash: await hashPassword(randomBytes(32).toString("base64")),
          role: "home_owner",
          isSystem: true,
        },
        select: { id: true, isSystem: true },
      });
    }

    const existing = await destination.property.findMany({
      where: { id: { in: sourceListings.map(({ id }) => id) } },
      select: { id: true, listerId: true, title: true },
    });
    const conflicts = existing.filter(
      (listing) => listing.listerId !== publisher!.id || !listing.title.startsWith("Sample - "),
    );
    if (conflicts.length) {
      throw new Error("A local sample ID already belongs to non-sample production data.");
    }
    const existingIds = new Set(existing.map(({ id }) => id));
    const pending = sourceListings.filter(({ id }) => !existingIds.has(id));

    const entries = pending.map((listing) => {
      return {
        id: listing.id,
        listerId: publisher!.id,
        listerType: "home_owner" as const,
        title: sampleTitle(listing.title),
        description: `Sample preview only - not a real rental offer. Contact and viewings are disabled.`,
        propertyType: listing.propertyType,
        city: listing.city,
        area: listing.area,
        address: `Sample address, ${listing.area}, ${listing.city}`,
        monthlyRent: listing.monthlyRent,
        securityDeposit: listing.securityDeposit,
        advanceAmount: listing.advanceAmount,
        advanceTerms: "Sample terms only; not a real rental offer.",
        bedrooms: listing.bedrooms,
        bathrooms: listing.bathrooms,
        areaSqFt: listing.areaSqFt,
        amenities: [],
        images: [],
        availabilityStatus: "available" as const,
      };
    });

    if (entries.length) await destination.property.createMany({ data: entries });
    console.log(`Created ${entries.length} clearly labeled sample listings from the local preview data.`);
    console.log("No login accounts, lister contact details, exact addresses, verification documents, descriptions, or local photos were copied.");
  } finally {
    await destination.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
