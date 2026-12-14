/**
 * Demo data. Documents and listings go through the same database rules as real
 * ones: documents start as pending, an admin approves them, and only then can
 * listings go live.
 */
import "dotenv/config";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import type { DocumentType, PropertyType, SubmitterRole } from "../src/generated/prisma/client.ts";
import { hashPassword } from "../src/server/auth/password.ts";
import { encryptText, sha256 } from "../src/server/crypto.ts";
import { createPrisma } from "../src/server/prisma.ts";
import { storage } from "../src/server/storage/index.ts";

const DEMO_PASSWORD = "Password123!";
const db = createPrisma();

/** A plain drawing used as a placeholder photo. */
function placeholderPhoto(wall: string, roof: string, floors: number) {
  const top = 620 - floors * 170;
  const windows = Array.from({ length: floors }, (_, floor) =>
    [330, 520, 710]
      .map((x) => `<rect x="${x}" y="${top + 45 + floor * 170}" width="120" height="85" fill="#eaf4fb" stroke="#17233b" stroke-width="6"/>`)
      .join(""),
  ).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900">
    <rect width="1200" height="900" fill="#cfe3ee"/>
    <rect y="620" width="1200" height="280" fill="#b9b4a6"/>
    <rect x="260" y="${top}" width="640" height="${620 - top}" fill="${wall}"/>
    <rect x="235" y="${top - 35}" width="690" height="40" fill="${roof}"/>
    ${windows}
    <rect x="940" y="470" width="130" height="150" fill="${roof}"/>
  </svg>`;
  return sharp(Buffer.from(svg)).webp({ quality: 80 }).toBuffer();
}

/** An obviously fake document image. */
const sampleDocument = (owner: string, type: string) =>
  sharp(
    Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600">
      <rect width="900" height="600" fill="#fff"/>
      <text x="450" y="220" font-size="52" text-anchor="middle" font-family="sans-serif">SAMPLE - NOT A REAL DOCUMENT</text>
      <text x="450" y="330" font-size="36" text-anchor="middle" font-family="sans-serif">${type}</text>
      <text x="450" y="400" font-size="36" text-anchor="middle" font-family="sans-serif">${owner}</text>
    </svg>`),
  )
    .png()
    .toBuffer();

async function addDocument(userId: string, name: string, role: SubmitterRole, type: DocumentType) {
  const id = randomUUID();
  const key = `documents/${userId}/${id}.png`;
  const data = await sampleDocument(name, type);
  await storage().put("private", key, data, "image/png");
  return db.verificationDocument.create({
    data: {
      id, userId, roleAtSubmission: role, documentType: type,
      documentNumberEnc: type === "cnic" ? encryptText("00000-0000000-0") : null,
      fileUrl: key, mimeType: "image/png", sizeBytes: data.length, sha256: sha256(data),
    },
  });
}

type CategorySample = {
  title: string;
  propertyType: PropertyType;
  listerRole: "home_owner" | "agent";
  city: string;
  area: string;
  monthlyRent: number;
  bedrooms: number;
  bathrooms: number;
  areaSqFt: number;
  amenities: string[];
  colors: [string, string];
  floors: number;
  description: string;
};

const CATEGORY_SAMPLES: CategorySample[] = [
  {
    title: "Sample - Bright upper portion near local markets",
    propertyType: "upper_portion", listerRole: "home_owner", city: "Karachi", area: "Gulshan-e-Iqbal",
    monthlyRent: 58000, bedrooms: 2, bathrooms: 2, areaSqFt: 1200,
    amenities: ["gas", "parking"], colors: ["#e8c98f", "#7a4b36"], floors: 2,
    description: "An example upper portion listing with separate access and nearby shops.",
  },
  {
    title: "Sample - Ground-floor portion with private entrance",
    propertyType: "lower_portion", listerRole: "home_owner", city: "Karachi", area: "North Nazimabad",
    monthlyRent: 65000, bedrooms: 3, bathrooms: 2, areaSqFt: 1450,
    amenities: ["gas", "water_boring", "parking"], colors: ["#d9e0d2", "#4c6355"], floors: 1,
    description: "An example ground-floor portion listing close to everyday amenities.",
  },
  {
    title: "Sample - Family farm house with open lawn",
    propertyType: "farm_house", listerRole: "agent", city: "Lahore", area: "Raiwind Road",
    monthlyRent: 320000, bedrooms: 4, bathrooms: 5, areaSqFt: 5500,
    amenities: ["lawn", "parking", "security"], colors: ["#e5b7a0", "#5d3a4e"], floors: 2,
    description: "An example farm house listing with outdoor space for a larger household.",
  },
  {
    title: "Sample - City penthouse with rooftop access",
    propertyType: "penthouse", listerRole: "agent", city: "Islamabad", area: "F-7",
    monthlyRent: 350000, bedrooms: 3, bathrooms: 3, areaSqFt: 2600,
    amenities: ["lift", "parking", "rooftop"], colors: ["#c8d6e5", "#34495e"], floors: 4,
    description: "An example penthouse listing with rooftop access and city views.",
  },
  {
    title: "Sample - Furnished private room near transit",
    propertyType: "room", listerRole: "home_owner", city: "Karachi", area: "PECHS",
    monthlyRent: 35000, bedrooms: 1, bathrooms: 1, areaSqFt: 450,
    amenities: ["furnished", "internet", "security"], colors: ["#f1ede4", "#2f4a6b"], floors: 2,
    description: "An example private room listing for a renter looking for a compact stay.",
  },
  {
    title: "Sample - Residential plot in a planned community",
    propertyType: "residential_plot", listerRole: "home_owner", city: "Lahore", area: "Bahria Town",
    monthlyRent: 65000, bedrooms: 0, bathrooms: 0, areaSqFt: 3000,
    amenities: ["security"], colors: ["#b9d8bd", "#477457"], floors: 1,
    description: "An example residential plot listing. Confirm permitted use and terms before renting.",
  },
  {
    title: "Sample - Commercial plot near main road",
    propertyType: "commercial_plot", listerRole: "agent", city: "Karachi", area: "Korangi",
    monthlyRent: 220000, bedrooms: 0, bathrooms: 0, areaSqFt: 12000,
    amenities: ["security"], colors: ["#d9d3c7", "#625949"], floors: 1,
    description: "An example commercial plot listing. Confirm zoning and permitted use before renting.",
  },
  {
    title: "Sample - Agricultural land with road access",
    propertyType: "agricultural_land", listerRole: "agent", city: "Multan", area: "Shujabad Road",
    monthlyRent: 180000, bedrooms: 0, bathrooms: 0, areaSqFt: 100000,
    amenities: ["water_boring"], colors: ["#c9d89b", "#657b3e"], floors: 1,
    description: "An example agricultural land listing. Verify water access and land records in person.",
  },
  {
    title: "Sample - Industrial plot with truck access",
    propertyType: "industrial_plot", listerRole: "agent", city: "Faisalabad", area: "Industrial Estate",
    monthlyRent: 450000, bedrooms: 0, bathrooms: 0, areaSqFt: 25000,
    amenities: ["security"], colors: ["#c8d6e5", "#566779"], floors: 1,
    description: "An example industrial plot listing. Confirm utilities and industrial permissions.",
  },
  {
    title: "Sample - Bright office suite on main boulevard",
    propertyType: "office", listerRole: "agent", city: "Karachi", area: "Shahrah-e-Faisal",
    monthlyRent: 190000, bedrooms: 0, bathrooms: 0, areaSqFt: 2500,
    amenities: ["lift", "electricity_backup", "security"], colors: ["#e8c98f", "#7a4b36"], floors: 4,
    description: "An example office listing with lift access and backup power.",
  },
  {
    title: "Sample - Secure warehouse close to the motorway",
    propertyType: "warehouse", listerRole: "agent", city: "Lahore", area: "Sundar Industrial Estate",
    monthlyRent: 300000, bedrooms: 0, bathrooms: 0, areaSqFt: 10000,
    amenities: ["security", "electricity_backup"], colors: ["#d9e0d2", "#4c6355"], floors: 1,
    description: "An example warehouse listing with vehicle access and security.",
  },
  {
    title: "Sample - Production factory with loading area",
    propertyType: "factory", listerRole: "agent", city: "Faisalabad", area: "Small Industrial Estate",
    monthlyRent: 500000, bedrooms: 0, bathrooms: 0, areaSqFt: 20000,
    amenities: ["electricity_backup", "security"], colors: ["#d9d3c7", "#625949"], floors: 2,
    description: "An example factory listing. Confirm machinery, utilities, and permissions separately.",
  },
  {
    title: "Sample - Multi-floor commercial building",
    propertyType: "building", listerRole: "agent", city: "Islamabad", area: "I-9",
    monthlyRent: 450000, bedrooms: 0, bathrooms: 0, areaSqFt: 8000,
    amenities: ["lift", "parking", "security"], colors: ["#c8d6e5", "#34495e"], floors: 4,
    description: "An example commercial building listing with multiple usable floors.",
  },
  {
    title: "Sample - Flexible commercial unit for lease",
    propertyType: "other_commercial", listerRole: "agent", city: "Lahore", area: "Johar Town",
    monthlyRent: 200000, bedrooms: 0, bathrooms: 0, areaSqFt: 1800,
    amenities: ["parking", "security"], colors: ["#e5b7a0", "#5d3a4e"], floors: 2,
    description: "An example flexible commercial unit. Confirm the permitted business use before renting.",
  },
];

async function addCategorySample(
  listerId: string,
  sample: CategorySample,
) {
  const id = randomUUID();
  const key = `properties/${id}/${randomUUID()}.webp`;
  const data = await placeholderPhoto(sample.colors[0], sample.colors[1], sample.floors);
  await storage().put("public", key, data, "image/webp");
  await db.property.create({
    data: {
      id,
      title: sample.title,
      propertyType: sample.propertyType,
      city: sample.city,
      area: sample.area,
      monthlyRent: sample.monthlyRent,
      bedrooms: sample.bedrooms,
      bathrooms: sample.bathrooms,
      areaSqFt: sample.areaSqFt,
      amenities: sample.amenities,
      description: `Sample listing for local preview only. Not a real rental offer. ${sample.description}`,
      address: `Sample address, ${sample.area}, ${sample.city}`,
      securityDeposit: sample.monthlyRent * 2,
      advanceAmount: sample.monthlyRent,
      advanceTerms: "Sample terms for preview only",
      images: [key],
      listerId,
      listerType: sample.listerRole,
      availabilityStatus: "available",
    },
  });
}

async function addMissingCategorySamples() {
  const existing = new Set(
    (await db.property.findMany({ select: { propertyType: true } })).map((property) => property.propertyType),
  );
  const missing = CATEGORY_SAMPLES.filter((sample) => !existing.has(sample.propertyType));
  if (missing.length === 0) {
    console.log("Every property category already has a listing.");
    return;
  }

  const listers = await db.user.findMany({
    where: { role: { in: ["home_owner", "agent"] }, verificationStatus: "verified", accountStatus: "active" },
    select: { id: true, role: true },
  });
  for (const sample of missing) {
    const lister = listers.find((user) => user.role === sample.listerRole);
    if (!lister) {
      throw new Error(`An active, verified ${sample.listerRole} account is required to add ${sample.propertyType} sample listings.`);
    }
    await addCategorySample(lister.id, sample);
    existing.add(sample.propertyType);
  }
  console.log(`Added ${missing.length} clearly labelled local sample listings for missing categories.`);
}

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("The seed creates accounts with a public password. Never run it in production.");
  }
  if (await db.user.count()) {
    await addMissingCategorySamples();
    return;
  }

  const passwordHash = await hashPassword(DEMO_PASSWORD);
  const user = (data: {
    fullName: string; email: string; phone: string;
    role: "tenant" | "home_owner" | "agent" | "admin"; agencyName?: string;
  }) => db.user.create({ data: { ...data, passwordHash } });

  const admin = await user({ fullName: "Demo Admin", email: "admin@example.com", phone: "+920000000001", role: "admin" });
  await user({ fullName: "Demo Tenant", email: "tenant@example.com", phone: "+920000000002", role: "tenant" });
  const owner = await user({ fullName: "Demo Owner", email: "owner@example.com", phone: "+920000000003", role: "home_owner" });
  const agent = await user({
    fullName: "Demo Agent", email: "agent@example.com", phone: "+920000000004",
    role: "agent", agencyName: "Sample Estate Agency",
  });
  const waiting = await user({ fullName: "Pending Owner", email: "pending@example.com", phone: "+920000000005", role: "home_owner" });

  // Approved paperwork. The database marks these users "verified" by itself.
  const approved = [
    await addDocument(owner.id, owner.fullName, "home_owner", "cnic"),
    await addDocument(owner.id, owner.fullName, "home_owner", "utility_bill"),
    await addDocument(agent.id, agent.fullName, "agent", "cnic"),
    await addDocument(agent.id, agent.fullName, "agent", "agency_registration"),
  ];
  await db.verificationDocument.updateMany({
    where: { id: { in: approved.map((d) => d.id) } },
    data: { status: "approved", reviewedById: admin.id, reviewedAt: new Date() },
  });

  // One applicant left in the admin's review queue.
  await addDocument(waiting.id, waiting.fullName, "home_owner", "cnic");
  await addDocument(waiting.id, waiting.fullName, "home_owner", "allotment_letter");

  const listings = [
    {
      by: owner, title: "Bright 3 bedroom portion near NED University", propertyType: "portion" as const,
      city: "Karachi", area: "Gulshan-e-Iqbal", monthlyRent: 65000, bedrooms: 3, bathrooms: 3, areaSqFt: 1600,
      amenities: ["gas", "water_boring", "parking"], colors: ["#e8c98f", "#7a4b36"], floors: 2,
    },
    {
      by: owner, title: "Two bedroom apartment with lift and backup power", propertyType: "apartment" as const,
      city: "Karachi", area: "North Nazimabad", monthlyRent: 45000, bedrooms: 2, bathrooms: 2, areaSqFt: 950,
      amenities: ["lift", "electricity_backup", "security"], colors: ["#d9e0d2", "#4c6355"], floors: 3,
    },
    {
      by: owner, title: "Street-facing shop near a busy market", propertyType: "shop" as const,
      city: "Karachi", area: "Gulshan-e-Iqbal", monthlyRent: 90000, bedrooms: 0, bathrooms: 0, areaSqFt: 650,
      amenities: ["security", "electricity_backup"], colors: ["#e8c98f", "#7a4b36"], floors: 2,
    },
    {
      by: agent, title: "Independent 4 bedroom house with lawn", propertyType: "house" as const,
      city: "Karachi", area: "DHA Phase 6", monthlyRent: 220000, bedrooms: 4, bathrooms: 5, areaSqFt: 3600,
      amenities: ["parking", "lawn", "servant_quarter", "solar"], colors: ["#f1ede4", "#2f4a6b"], floors: 2,
    },
    {
      by: agent, title: "Furnished villa in a gated community", propertyType: "villa" as const,
      city: "Lahore", area: "Bahria Town", monthlyRent: 180000, bedrooms: 5, bathrooms: 6, areaSqFt: 4500,
      amenities: ["furnished", "security", "parking", "lawn"], colors: ["#e5b7a0", "#5d3a4e"], floors: 2,
    },
    {
      by: agent, title: "Compact apartment close to the Blue Area", propertyType: "apartment" as const,
      city: "Islamabad", area: "F-8 Markaz", monthlyRent: 85000, bedrooms: 2, bathrooms: 2, areaSqFt: 1100,
      amenities: ["lift", "internet", "parking"], colors: ["#c8d6e5", "#34495e"], floors: 3,
    },
  ];

  for (const { by, colors, floors, ...listing } of listings) {
    const id = randomUUID();
    const key = `properties/${id}/${randomUUID()}.webp`;
    await storage().put("public", key, await placeholderPhoto(colors[0]!, colors[1]!, floors), "image/webp");
    await db.property.create({
      data: {
        id,
        ...listing,
        listerId: by.id,
        listerType: by.role === "agent" ? "agent" : "home_owner",
        description:
          "Demo listing for testing the platform. Well ventilated rooms, a fitted kitchen and easy access to schools and markets.",
        address: `${listing.propertyType === "shop" ? "Shop" : "House"} 00, Sample Street, ${listing.area}`,
        securityDeposit: listing.monthlyRent * 2,
        advanceAmount: listing.monthlyRent,
        advanceTerms: "One month in advance, adjusted against rent",
        images: [key],
        availabilityStatus: "available",
      },
    });
  }

  await addMissingCategorySamples();
  console.log(`Seeded 5 users and ${listings.length + CATEGORY_SAMPLES.length} listings. All demo accounts use the password ${DEMO_PASSWORD}`);
  console.log("  admin@example.com, tenant@example.com, owner@example.com, agent@example.com, pending@example.com");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
