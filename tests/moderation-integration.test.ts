import "server-only";
import { describe, test, expect, beforeAll, afterEach } from "vitest";

// ─── TEST DATABASE VERIFICATION (before any imports) ───────────────────────
// Strict checks to prevent accidental production database connection.

const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL;
if (!TEST_DATABASE_URL) {
  throw new Error("TEST_DATABASE_URL environment variable is required");
}

// Parse URL and validate components
const dbUrl = new URL(TEST_DATABASE_URL);
const dbName = dbUrl.pathname.split("/").pop();
const dbHost = dbUrl.hostname;
const dbPort = dbUrl.port || "5432";

// Exact database name check (not "includes" — must be exact)
if (dbName !== "house_rental_test") {
  throw new Error(`Database name must be exactly "house_rental_test", got: "${dbName}"`);
}

// Host must be localhost or IPv6 loopback
if (!["localhost", "127.0.0.1", "::1"].includes(dbHost)) {
  throw new Error(`Database host must be localhost or 127.0.0.1, got: "${dbHost}"`);
}

// Port must be standard PostgreSQL (not pooler/proxy)
const allowedPorts = ["5432", "5433", "5434"];
if (!allowedPorts.includes(dbPort)) {
  throw new Error(`Database port must be standard PostgreSQL (${allowedPorts.join(", ")}), got: "${dbPort}"`);
}

// Reject pooled/proxy URLs (look for keywords like "pgbouncer", "pgpool", "pooling")
if (TEST_DATABASE_URL.toLowerCase().includes("pool")) {
  throw new Error("Pooled connection URLs are not allowed for integration tests");
}

// Ensure DATABASE_URL is not set (prevent fallback to production)
if (process.env.DATABASE_URL && process.env.DATABASE_URL !== TEST_DATABASE_URL) {
  throw new Error("DATABASE_URL must not be set separately — use TEST_DATABASE_URL only");
}

// Set NODE_ENV to test context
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

  // CRITICAL: Verify current_database() through actual Prisma connection
  const dbCheck = await testDb.$queryRaw<[{ current_database: string }]>`
    SELECT current_database()
  `;
  const connectedDb = dbCheck[0]?.current_database;
  if (connectedDb !== "house_rental_test") {
    throw new Error(
      `Connected database verification failed: expected "house_rental_test", connected to "${connectedDb}"`,
    );
  }
});

afterEach(async () => {
  // Clean up non-audit data (audit logs are append-only, never modified)
  try {
    await testDb.$transaction(async (tx) => {
      // Delete in dependency order, skipping audit logs
      await tx.listingFlag.deleteMany({});
      await tx.property.deleteMany({});
      await tx.user.deleteMany({});
      await tx.account.deleteMany({});
      // AUDIT LOGS: Never deleted or modified
    });
  } catch (e) {
    console.error("Cleanup failed:", e);
    throw e;
  }
});

// ─── TEST FIXTURES ─────────────────────────────────────────────────────────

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

// ─── TESTS ────────────────────────────────────────────────────────────────

describe("A1: Payment CAS Concurrency", () => {
  test("two independent transactions race on conditional update and one wins", async () => {
    const { approvePayment } = await import("@/server/services/payment.service");
    const admin = await createUser(adminUser());
    const paymentOwner = await createUser(ownerUser());

    // Create a subscription linked to paymentOwner, not admin
    const subscription = await testDb.userSubscription.create({
      data: {
        id: "sub-" + Math.random().toString(36).slice(2),
        userId: paymentOwner.id,
        type: "monthly",
        status: "pending",
      },
    });

    // Payment owned by paymentOwner, approved by admin
    const payment = await testDb.payment.create({
      data: {
        id: "pay-" + Math.random().toString(36).slice(2),
        type: "subscription",
        amount: 5000,
        status: "pending",
        userId: paymentOwner.id,
        referenceId: subscription.id,
      },
    });

    // Create two independent Prisma clients to simulate concurrent requests from different connections
    const client1 = new PrismaCtor({ datasources: { db: { url: TEST_DATABASE_URL } } });
    const client2 = new PrismaCtor({ datasources: { db: { url: TEST_DATABASE_URL } } });

    await Promise.all([client1.$connect(), client2.$connect()]);

    try {
      // Both clients start transactions simultaneously, each attempting to approve the same payment.
      // This tests the CAS updateMany behavior under concurrent access.
      // LIMITATION: This test does not prove both transactions observed "pending" status before
      // either CAS update — it only proves two independent transactions race with CAS winner-take-all.
      // To prove both observed "pending" would require:
      // 1. Invasive modification of approvePayment to accept a sync hook, OR
      // 2. Database-level transaction state inspection, OR
      // 3. Post-hoc analysis of transaction timestamps
      // None of these are implemented here. This test validates CAS winner-take-all semantics.
      const results = await Promise.allSettled([
        client1.$transaction((tx1) => approvePayment(admin, payment.id, "completed", tx1)),
        client2.$transaction((tx2) => approvePayment(admin, payment.id, "completed", tx2)),
      ]);

      // Exactly one should succeed, one should throw conflict from CAS updateMany
      const succeeded = results.filter((r) => r.status === "fulfilled");
      const failed = results.filter((r) => r.status === "rejected");

      expect(succeeded.length + failed.length).toBe(2);
      expect(succeeded.length).toBe(1);
      expect(failed.length).toBe(1);

      // Verify the failed transaction threw the expected conflict error
      const failedResult = failed[0];
      if (failedResult.status === "rejected") {
        expect(failedResult.reason?.message).toMatch(/already been processed|conflict/i);
      }

      // CAS updateMany enforced: exactly one audit record was created
      const audits = await testDb.moderationAuditLog.findMany({
        where: { targetId: payment.id, action: "payment_approved" },
      });
      expect(audits.length).toBe(1);

      // Verify payment status reflects the winner
      const paymentAfter = await testDb.payment.findUnique({ where: { id: payment.id } });
      expect(paymentAfter?.status).toBe("completed");
      expect(paymentAfter?.reviewedById).toBe(admin.id);

      // Verify downstream subscription activation was applied exactly once to paymentOwner's subscription
      const subscriptionAfter = await testDb.userSubscription.findUnique({
        where: { id: subscription.id },
      });
      expect(subscriptionAfter?.userId).toBe(paymentOwner.id);
      expect(subscriptionAfter?.status).toBe("active");

      // Verify no duplicate subscription record was created
      const allSubscriptionsForOwner = await testDb.userSubscription.findMany({
        where: { userId: paymentOwner.id },
      });
      expect(allSubscriptionsForOwner.length).toBe(1);
    } finally {
      await client1.$disconnect();
      await client2.$disconnect();
    }
  });
});

describe("A2: Listing Block/Unblock Audit", () => {
  test("block records actual availabilityStatus in audit", async () => {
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
    expect(audit?.toStatus).toBe("hidden");
  });

  test("unblock records status change", async () => {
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
    const blocked = audits.find((a) => a.action === "listing_blocked");
    const unblocked = audits.find((a) => a.action === "listing_unblocked");
    expect(blocked?.toStatus).toBe("hidden");
    expect(unblocked?.toStatus).toBe("available");
  });
});

describe("A3: Account Suspension CAS", () => {
  test("suspend with CAS prevents duplicate audit", async () => {
    const { setAccountStatus } = await import("@/server/services/moderation.service");
    const admin = await createUser(adminUser());
    const user = await createUser(ownerUser());

    // Suspend once
    await setAccountStatus(admin, user.id, "suspended");

    // Try again — should throw conflict
    try {
      await setAccountStatus(admin, user.id, "suspended");
      throw new Error("Should have thrown conflict");
    } catch (e) {
      if (!(e instanceof Error) || !e.message.includes("already")) throw e;
    }

    // Verify only one audit record
    const audits = await testDb.moderationAuditLog.findMany({
      where: { targetId: user.id, action: "account_suspended" },
    });
    expect(audits.length).toBe(1);
  });

  test("records actual fromStatus", async () => {
    const { setAccountStatus } = await import("@/server/services/moderation.service");
    const admin = await createUser(adminUser());
    const user = await createUser(ownerUser());

    await setAccountStatus(admin, user.id, "suspended");

    const audit = await testDb.moderationAuditLog.findFirst({
      where: { targetId: user.id, action: "account_suspended" },
    });

    expect(audit?.fromStatus).toBe("active");
    expect(audit?.toStatus).toBe("suspended");
  });
});

describe("A4: Admin Deletion Audit", () => {
  test("admin deletion records audit", async () => {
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

  test("owner deletion does not record audit", async () => {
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

describe("A5: Transaction Injection and Explicit Ownership", () => {
  test("setListingBlock accepts injected transaction", async () => {
    const { setListingBlock } = await import("@/server/services/moderation.service");
    const admin = await createUser(adminUser());
    const owner = await createUser(ownerUser());
    const property = await createProperty(owner.id);

    // Caller owns transaction, injects it
    await testDb.$transaction(async (tx) => {
      await setListingBlock(property.id, "spam", admin, tx);
    });

    const audit = await testDb.moderationAuditLog.findFirst({
      where: { targetId: property.id, action: "listing_blocked" },
    });
    expect(audit).toBeDefined();
  });

  test("setAccountStatus accepts injected transaction", async () => {
    const { setAccountStatus } = await import("@/server/services/moderation.service");
    const admin = await createUser(adminUser());
    const user = await createUser(ownerUser());

    await testDb.$transaction(async (tx) => {
      await setAccountStatus(admin, user.id, "suspended", tx);
    });

    const audit = await testDb.moderationAuditLog.findFirst({
      where: { targetId: user.id, action: "account_suspended" },
    });
    expect(audit).toBeDefined();
  });

  test("remove accepts injected transaction", async () => {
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

  test("rolls back business state and audit on error within transaction", async () => {
    const { setListingBlock } = await import("@/server/services/moderation.service");
    const admin = await createUser(adminUser());
    const owner = await createUser(ownerUser());
    const property = await createProperty(owner.id);

    const initialStatus = "available";

    // Try to modify within transaction that will fail
    try {
      await testDb.$transaction(async (tx) => {
        await setListingBlock(property.id, "spam", admin, tx);

        // Verify audit was written inside transaction
        const auditInTx = await tx.moderationAuditLog.findFirst({
          where: { targetId: property.id },
        });
        expect(auditInTx).toBeDefined();

        // Now throw error — entire transaction should roll back
        throw new Error("Intentional rollback test");
      });
    } catch (e) {
      if (!(e instanceof Error) || !e.message.includes("Intentional")) throw e;
    }

    // After rollback, verify no audit record exists
    const auditAfterRollback = await testDb.moderationAuditLog.findFirst({
      where: { targetId: property.id },
    });
    expect(auditAfterRollback).toBeUndefined();

    // Verify property status unchanged
    const propertyAfterRollback = await testDb.property.findUnique({
      where: { id: property.id },
    });
    expect(propertyAfterRollback?.availabilityStatus).toBe(initialStatus);
  });
});

describe("Audit Log Immutability", () => {
  test("trigger rejects UPDATE to audit logs", async () => {
    const admin = await createUser(adminUser());
    const owner = await createUser(ownerUser());
    const property = await createProperty(owner.id);

    // Create an audit log
    const audit = await testDb.moderationAuditLog.create({
      data: {
        adminId: admin.id,
        action: "listing_blocked",
        targetType: "property",
        targetId: property.id,
        fromStatus: "available",
        toStatus: "hidden",
      },
    });

    // Try to UPDATE it via raw SQL
    try {
      await testDb.$executeRaw`UPDATE moderation_audit_logs SET action = 'other' WHERE id = ${audit.id}`;
      throw new Error("UPDATE should have been rejected by trigger");
    } catch (e) {
      if (!(e instanceof Error)) throw e;
      // Expected: trigger should reject this
      if (!e.message.toLowerCase().includes("trigger") && !e.message.toLowerCase().includes("new row")) {
        throw e;
      }
    }

    // Verify audit log is unchanged
    const auditAfter = await testDb.moderationAuditLog.findUnique({ where: { id: audit.id } });
    expect(auditAfter?.action).toBe("listing_blocked");
  });

  test("trigger rejects DELETE from audit logs", async () => {
    const admin = await createUser(adminUser());
    const owner = await createUser(ownerUser());
    const property = await createProperty(owner.id);

    // Create an audit log
    const audit = await testDb.moderationAuditLog.create({
      data: {
        adminId: admin.id,
        action: "listing_blocked",
        targetType: "property",
        targetId: property.id,
        fromStatus: "available",
        toStatus: "hidden",
      },
    });

    // Try to DELETE it via raw SQL
    try {
      await testDb.$executeRaw`DELETE FROM moderation_audit_logs WHERE id = ${audit.id}`;
      throw new Error("DELETE should have been rejected by trigger");
    } catch (e) {
      if (!(e instanceof Error)) throw e;
      // Expected: trigger should reject this
      if (!e.message.toLowerCase().includes("trigger") && !e.message.toLowerCase().includes("old row")) {
        throw e;
      }
    }

    // Verify audit log still exists
    const auditAfter = await testDb.moderationAuditLog.findUnique({ where: { id: audit.id } });
    expect(auditAfter).toBeDefined();
    expect(auditAfter?.id).toBe(audit.id);
  });

  test("cleanup never touches audit logs", async () => {
    const admin = await createUser(adminUser());
    const owner = await createUser(ownerUser());
    const property = await createProperty(owner.id);

    // Create an audit log
    const audit = await testDb.moderationAuditLog.create({
      data: {
        adminId: admin.id,
        action: "listing_blocked",
        targetType: "property",
        targetId: property.id,
        fromStatus: "available",
        toStatus: "hidden",
      },
    });

    // Run cleanup (like afterEach does)
    await testDb.$transaction(async (tx) => {
      await tx.listingFlag.deleteMany({});
      await tx.property.deleteMany({});
      await tx.user.deleteMany({});
      await tx.account.deleteMany({});
      // Note: moderationAuditLog is NOT deleted
    });

    // Verify audit log persists
    const auditAfterCleanup = await testDb.moderationAuditLog.findUnique({ where: { id: audit.id } });
    expect(auditAfterCleanup).toBeDefined();
  });
});
