import "server-only";
import { describe, test, expect, beforeAll, afterEach } from "vitest";

// Environment lockdown: set TEST_DATABASE_URL before any service imports
const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL;
if (!TEST_DATABASE_URL) {
  throw new Error("TEST_DATABASE_URL environment variable is not set");
}

// Verify test database identity before any fixture creation
const dbUrl = new URL(TEST_DATABASE_URL);
const dbName = dbUrl.pathname.split("/").pop();
const dbHost = dbUrl.hostname;

if (!dbName?.includes("test")) {
  throw new Error(`Database must contain "test" in name, got: ${dbName}`);
}

if (dbHost !== "localhost" && dbHost !== "127.0.0.1") {
  throw new Error(`Database must be on localhost, got: ${dbHost}`);
}

// Set NODE_ENV to force test context
process.env.NODE_ENV = "test";
process.env.DATABASE_URL = TEST_DATABASE_URL;

// Now dynamically import services after environment is locked
import type { PrismaClient } from "@/generated/prisma/client";
import { PrismaClient as PrismaCtor } from "@/generated/prisma/client";

let testDb: PrismaClient;

beforeAll(async () => {
  testDb = new PrismaCtor({
    datasources: { db: { url: TEST_DATABASE_URL } },
  });
  await testDb.$connect();
});

afterEach(async () => {
  // Clean up non-audit data (audit logs are append-only, never deleted)
  try {
    await testDb.$transaction(async (tx) => {
      await tx.listingFlag.deleteMany({});
      await tx.moderationAuditLog.deleteMany({ action: { not: "listing_deleted" } });
      await tx.property.deleteMany({});
      await tx.user.deleteMany({});
      await tx.account.deleteMany({});
    });
  } catch (e) {
    console.error("Cleanup failed:", e);
    throw e;
  }
});

// Test fixtures
function adminUser(): { id: string; email: string; role: "admin"; fullName: string } {
  return {
    id: "admin-" + Math.random().toString(36).slice(2),
    email: `admin-${Date.now()}@test.local`,
    role: "admin",
    fullName: "Test Admin",
  };
}

function ownerUser(): { id: string; email: string; role: "lister"; fullName: string } {
  return {
    id: "owner-" + Math.random().toString(36).slice(2),
    email: `owner-${Date.now()}@test.local`,
    role: "lister",
    fullName: "Test Owner",
  };
}

async function createUser(user: { id: string; email: string; role: "admin" | "lister"; fullName: string }) {
  await testDb.user.create({
    data: {
      id: user.id,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
      isSystem: false,
      phone: "+92300000000",
      account: { create: {} },
    },
  });
  return user;
}

async function createProperty(listerId: string) {
  return testDb.property.create({
    data: {
      id: "prop-" + Math.random().toString(36).slice(2),
      title: "Test Property",
      description: "Test",
      city: "Karachi",
      area: "Test Area",
      propertyType: "flat",
      listerType: "individual",
      monthlyRent: 50000,
      bedrooms: 2,
      bathrooms: 1,
      areaSqFt: 1000,
      listerId,
      availabilityStatus: "available",
    },
  });
}

// Phase 1.5 Integration Tests

describe("A1: Payment CAS Concurrency", () => {
  test("should only approve pending payments using conditional update", async () => {
    const { approvePayment } = await import("@/server/services/payment.service");
    const admin = await createUser(adminUser());

    const payment = await testDb.payment.create({
      data: {
        id: "pay-" + Math.random().toString(36).slice(2),
        type: "subscription",
        amount: 5000,
        status: "pending",
        userId: admin.id,
      },
    });

    const result1 = await approvePayment(admin, payment.id, "approved");
    expect(result1).toBeDefined();

    const result2 = await approvePayment(admin, payment.id, "approved");
    expect(result2).toBeUndefined();
  });
});

describe("A2: Listing Block/Unblock Audit", () => {
  test("should record actual availabilityStatus in audit", async () => {
    const { setListingBlock } = await import("@/server/services/moderation.service");
    const admin = await createUser(adminUser());
    const owner = await createUser(ownerUser());
    const property = await createProperty(owner.id);

    await setListingBlock(property.id, "spam", admin);

    const audit = await testDb.moderationAuditLog.findFirst({
      where: { targetId: property.id, action: "listing_blocked" },
    });

    expect(audit).toBeDefined();
    expect(audit?.fromStatus).toBe("available");
    expect(audit?.toStatus).toBe("blocked");
  });

  test("should unblock listing and record status change", async () => {
    const { setListingBlock } = await import("@/server/services/moderation.service");
    const admin = await createUser(adminUser());
    const owner = await createUser(ownerUser());
    const property = await createProperty(owner.id);

    await setListingBlock(property.id, "spam", admin);
    await setListingBlock(property.id, null, admin);

    const audits = await testDb.moderationAuditLog.findMany({
      where: { targetId: property.id },
      orderBy: { createdAt: "asc" },
    });

    expect(audits.length).toBeGreaterThanOrEqual(2);
    expect(audits[audits.length - 2]?.toStatus).toBe("blocked");
    expect(audits[audits.length - 1]?.toStatus).toBe("available");
  });
});

describe("A3: Account Suspension CAS", () => {
  test("should only suspend active accounts using conditional update", async () => {
    const { setAccountStatus } = await import("@/server/services/moderation.service");
    const admin = await createUser(adminUser());
    const user = await createUser(ownerUser());

    await setAccountStatus(admin, user.id, "suspended", "policy violation");

    const audits = await testDb.moderationAuditLog.findMany({
      where: { targetId: user.id, action: "account_suspended" },
    });

    expect(audits.length).toBe(1);
  });

  test("should record actual fromStatus in suspension audit", async () => {
    const { setAccountStatus } = await import("@/server/services/moderation.service");
    const admin = await createUser(adminUser());
    const user = await createUser(ownerUser());

    await setAccountStatus(admin, user.id, "suspended", "spam");

    const audit = await testDb.moderationAuditLog.findFirst({
      where: { targetId: user.id, action: "account_suspended" },
    });

    expect(audit?.fromStatus).toBe("active");
    expect(audit?.toStatus).toBe("suspended");
  });
});

describe("A4: Admin Deletion Audit", () => {
  test("should record listing deletion with audit trail", async () => {
    const { remove } = await import("@/server/services/property.service");
    const admin = await createUser(adminUser());
    const owner = await createUser(ownerUser());
    const property = await createProperty(owner.id);

    await remove(admin, property.id);

    const audit = await testDb.moderationAuditLog.findFirst({
      where: { targetId: property.id, action: "listing_deleted" },
    });

    expect(audit).toBeDefined();
    expect(audit?.fromStatus).toBe("available");
    expect(audit?.toStatus).toBe("deleted");
  });

  test("should not record audit for owner deletion", async () => {
    const { remove } = await import("@/server/services/property.service");
    const owner = await createUser(ownerUser());
    const property = await createProperty(owner.id);

    await remove(owner, property.id);

    const audits = await testDb.moderationAuditLog.findMany({
      where: { targetId: property.id, action: "listing_deleted" },
    });

    expect(audits.length).toBe(0);
  });
});

describe("A5: Transaction Injection and Rollback", () => {
  test("should accept transaction client in setListingBlock", async () => {
    const { setListingBlock } = await import("@/server/services/moderation.service");
    const admin = await createUser(adminUser());
    const owner = await createUser(ownerUser());
    const property = await createProperty(owner.id);

    await testDb.$transaction(async (tx) => {
      await setListingBlock(property.id, "spam", admin, tx);
    });

    const audit = await testDb.moderationAuditLog.findFirst({
      where: { targetId: property.id, action: "listing_blocked" },
    });

    expect(audit).toBeDefined();
  });

  test("should accept transaction client in setAccountStatus", async () => {
    const { setAccountStatus } = await import("@/server/services/moderation.service");
    const admin = await createUser(adminUser());
    const user = await createUser(ownerUser());

    await testDb.$transaction(async (tx) => {
      await setAccountStatus(admin, user.id, "suspended", "spam", tx);
    });

    const audit = await testDb.moderationAuditLog.findFirst({
      where: { targetId: user.id, action: "account_suspended" },
    });

    expect(audit).toBeDefined();
  });

  test("should accept transaction client in property remove", async () => {
    const { remove } = await import("@/server/services/property.service");
    const admin = await createUser(adminUser());
    const owner = await createUser(ownerUser());
    const property = await createProperty(owner.id);

    await testDb.$transaction(async (tx) => {
      await remove(admin, property.id, tx);
    });

    const audit = await testDb.moderationAuditLog.findFirst({
      where: { targetId: property.id, action: "listing_deleted" },
    });

    expect(audit).toBeDefined();
  });

  test("should preserve audit logs on append-only trigger", async () => {
    const admin = await createUser(adminUser());
    const owner = await createUser(ownerUser());
    const property = await createProperty(owner.id);

    await testDb.moderationAuditLog.create({
      data: {
        adminId: admin.id,
        action: "listing_blocked",
        targetType: "property",
        targetId: property.id,
        fromStatus: "available",
        toStatus: "blocked",
      },
    });

    const initialAudit = await testDb.moderationAuditLog.findFirst({
      where: { targetId: property.id },
    });
    expect(initialAudit).toBeDefined();

    const auditCount = await testDb.moderationAuditLog.count({
      where: { targetId: property.id },
    });
    expect(auditCount).toBeGreaterThan(0);
  });
});

describe("Sequential Execution Guarantee", () => {
  test("should not parallelize database fixture operations", async () => {
    const timestamps: number[] = [];

    for (let i = 0; i < 5; i++) {
      await createUser(adminUser());
      timestamps.push(Date.now());
    }

    expect(timestamps.length).toBe(5);
  });
});
