/**
 * Demo data. Documents and listings go through the same database rules as real
 * ones: documents start as pending, an admin approves them, and only then can
 * listings go live.
 */
import "dotenv/config";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import type { DocumentType, SubmitterRole } from "../src/generated/prisma/client.ts";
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

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("The seed creates accounts with a public password. Never run it in production.");
  }
  if (await db.user.count()) {
    console.log("The database already has users, so nothing was changed. To start over: npm run db:reset");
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

  console.log(`Seeded 5 users and ${listings.length} listings. All demo accounts use the password ${DEMO_PASSWORD}`);
  console.log("  admin@example.com, tenant@example.com, owner@example.com, agent@example.com, pending@example.com");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
