/**
 * Proves the rules hold at the database level, bypassing the API completely.
 * Needs a migrated database. Everything runs in transactions that are rolled back.
 */
import "dotenv/config";
import assert from "node:assert/strict";
import { randomInt, randomUUID } from "node:crypto";
import { after, describe, test } from "node:test";
import pg from "pg";

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
after(() => client.end());

const q = (sql: string, params: unknown[] = []) => client.query(sql, params);

async function inRollback(run: () => Promise<void>) {
  await q("BEGIN");
  try {
    await run();
  } finally {
    await q("ROLLBACK");
  }
}

/** Expects the statement to fail, then lets the transaction carry on. */
async function rejects(sql: string, params: unknown[], pattern: RegExp) {
  await q("SAVEPOINT s");
  await assert.rejects(q(sql, params), pattern);
  await q("ROLLBACK TO SAVEPOINT s");
}

async function user(role: string) {
  const id = randomUUID();
  await q(
    `INSERT INTO users (id, full_name, email, phone, password_hash, role)
     VALUES ($1, 'Test Person', $2, $3, 'x', $4)`,
    [id, `${id}@test.invalid`, `+92${randomInt(1e9, 9e9)}`, role],
  );
  return id;
}

async function doc(userId: string, role: string, type: string, propertyId?: string) {
  const id = randomUUID();
  await q(
    `INSERT INTO verification_documents
       (id, user_id, property_id, location_fingerprint, role_at_submission,
        document_type, file_url, mime_type, size_bytes, sha256)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'image/png', 10, $8)`,
    [
      id, userId, propertyId ?? null, propertyId ? "0".repeat(64) : null,
      role, type, `test/${id}`, "0".repeat(64),
    ],
  );
  return id;
}

const review = (docId: string, admin: string, status: string) =>
  q(
    `UPDATE verification_documents SET status = $2::text::document_status, reviewed_by = $3, reviewed_at = now(),
       rejection_reason = CASE WHEN $2::text = 'approved' THEN NULL ELSE 'Not readable' END
     WHERE id = $1`,
    [docId, status, admin],
  );

const statusOf = async (id: string) =>
  (await q("SELECT verification_status AS s FROM users WHERE id = $1", [id])).rows[0].s;

const INSERT_PROPERTY = `INSERT INTO properties
  (id, lister_id, lister_type, title, description, property_type, city, area, address,
   monthly_rent, bedrooms, bathrooms, area_sq_ft, availability_status, is_verified_lister, updated_at)
  VALUES ($1, $2, $3, 't', 'd', 'house', 'Karachi', 'a', 'addr', 50000, 2, 2, 900, $4, true, now())`;

const property = async (lister: string, status = "hidden", claimedType = "home_owner") => {
  const id = randomUUID();
  await q(INSERT_PROPERTY, [id, lister, claimedType, status]);
  return id;
};

const row = async (id: string) =>
  (await q("SELECT lister_type, availability_status, is_verified_lister FROM properties WHERE id = $1", [id]))
    .rows[0];

describe("database rules", () => {
  test("verification follows the documents, and losing it hides listings", () =>
    inRollback(async () => {
      const [admin, owner] = [await user("admin"), await user("home_owner")];
      assert.equal(await statusOf(owner), "unverified");

      const cnic = await doc(owner, "home_owner", "cnic");
      assert.equal(await statusOf(owner), "unverified", "one of two requirements is not enough");
      const bill = await doc(owner, "home_owner", "utility_bill");
      assert.equal(await statusOf(owner), "pending");

      await review(cnic, admin, "approved");
      assert.equal(await statusOf(owner), "pending");
      await review(bill, admin, "reupload_requested");
      assert.equal(await statusOf(owner), "rejected");

      const again = await doc(owner, "home_owner", "utility_bill");
      assert.equal(await statusOf(owner), "pending", "a replacement puts the user back in review");
      await review(again, admin, "approved");
      assert.equal(await statusOf(owner), "verified");

      const home = await property(owner, "available");
      assert.equal((await row(home)).is_verified_lister, true);

      await review(again, admin, "rejected");
      assert.equal(await statusOf(owner), "rejected");
      assert.deepEqual(await row(home), {
        lister_type: "home_owner", availability_status: "hidden", is_verified_lister: false,
      });
    }));

  test("unverified listers cannot publish, even by writing SQL", () =>
    inRollback(async () => {
      const owner = await user("home_owner");
      await rejects(INSERT_PROPERTY, [randomUUID(), owner, "home_owner", "available"], /must be approved/);
      const draft = await property(owner);
      assert.equal((await row(draft)).is_verified_lister, false, "client-supplied flag is ignored");
      await rejects("UPDATE properties SET availability_status = 'available' WHERE id = $1", [draft], /RULE/);
      await rejects("UPDATE users SET verification_status = 'verified' WHERE id = $1", [owner], /not all been approved/);
    }));

  test("the system publisher can publish labeled samples only, and samples cannot receive inquiries", () =>
    inRollback(async () => {
      const tenantId = await user("tenant");
      const existingPublisher = await q(
        "SELECT id FROM users WHERE email = 'sample-listings@house-rental.invalid' AND is_system",
      );
      const publisherId = existingPublisher.rows[0]?.id ?? randomUUID();
      if (!existingPublisher.rowCount) {
        await q(
          `INSERT INTO users (id, full_name, email, phone, password_hash, role, is_system)
           VALUES ($1, 'House Rentals Sample Publisher', 'sample-listings@house-rental.invalid',
                   '+920000000000', 'not-a-login-password', 'home_owner', true)`,
          [publisherId],
        );
      }

      const sampleId = randomUUID();
      await q(
        `INSERT INTO properties
          (id, lister_id, lister_type, title, description, property_type, city, area, address,
           monthly_rent, bedrooms, bathrooms, area_sq_ft, availability_status, is_verified_lister, updated_at)
         VALUES ($1, $2, 'home_owner', 'Sample - Preview home',
           'A sample preview, not a real rental offer.', 'house', 'Karachi', 'Sample area',
           'Sample address', 50000, 2, 2, 900, 'available', true, now())`,
        [sampleId, publisherId],
      );
      assert.deepEqual(
        (await q(
          "SELECT lister_type, availability_status, is_verified_lister FROM properties WHERE id = $1",
          [sampleId],
        )).rows[0],
        { lister_type: "home_owner", availability_status: "available", is_verified_lister: false },
      );

      await rejects(
        `INSERT INTO properties
          (id, lister_id, lister_type, title, description, property_type, city, area, address,
           monthly_rent, bedrooms, bathrooms, area_sq_ft, availability_status, is_verified_lister, updated_at)
         VALUES ($1, $2, 'home_owner', 'Preview home',
           'This title is not marked as a sample.', 'house', 'Karachi', 'Sample area',
           'Sample address', 50000, 2, 2, 900, 'available', false, now())`,
        [randomUUID(), publisherId],
        /labeled sample listings/,
      );
      await rejects(
        "UPDATE properties SET title = 'Preview home' WHERE id = $1",
        [sampleId],
        /labeled sample listings/,
      );

      await rejects(
        `INSERT INTO inquiries (id, sender_id, receiver_id, property_id, message)
         VALUES ($1, $2, $3, $4, 'I would like to know more about this home.')`,
        [randomUUID(), tenantId, publisherId, sampleId],
        /real available property/,
      );
      await rejects(
        "UPDATE users SET full_name = 'Changed publisher' WHERE id = $1",
        [publisherId],
        /cannot be modified/,
      );
      await rejects(
        "UPDATE users SET is_system = false WHERE id = $1",
        [publisherId],
        /cannot be modified/,
      );

      const ordinaryOwner = await user("home_owner");
      await rejects(
        "UPDATE users SET is_system = true WHERE id = $1",
        [ordinaryOwner],
        /System account status cannot be changed/,
      );
    }));

  test("plots and commercial listings require zero room counts", () =>
    inRollback(async () => {
      const owner = await user("home_owner");
      for (const type of ["shop", "office", "residential_plot"]) {
        const id = randomUUID();
        await q(
          `INSERT INTO properties
            (id, lister_id, lister_type, title, description, property_type, city, area, address,
             monthly_rent, bedrooms, bathrooms, area_sq_ft, availability_status, is_verified_lister, updated_at)
           VALUES ($1, $2, 'home_owner', 'Rental space', 'A property listing with clear rental terms.',
             $3, 'Karachi', 'Gulshan-e-Iqbal', 'Main Road', 55000, 0, 0, 700, 'hidden', false, now())`,
          [id, owner, type],
        );
        const saved = await q(
          "SELECT property_type::text AS type, bedrooms, bathrooms FROM properties WHERE id = $1",
          [id],
        );
        assert.deepEqual(saved.rows[0], { type, bedrooms: 0, bathrooms: 0 });
      }

      await rejects(
        `INSERT INTO properties
          (id, lister_id, lister_type, title, description, property_type, city, area, address,
           monthly_rent, bedrooms, bathrooms, area_sq_ft, availability_status, is_verified_lister, updated_at)
         VALUES ($1, $2, 'home_owner', 'Office space', 'An office listing with clear rental terms.',
           'office', 'Karachi', 'Gulshan-e-Iqbal', 'Main Road', 55000, 1, 0, 700, 'hidden', false, now())`,
        [randomUUID(), owner],
        /properties_non_residential_room_counts/,
      );

      const roomId = randomUUID();
      await q(
        `INSERT INTO properties
          (id, lister_id, lister_type, title, description, property_type, city, area, address,
           monthly_rent, bedrooms, bathrooms, area_sq_ft, availability_status, is_verified_lister, updated_at)
         VALUES ($1, $2, 'home_owner', 'Private room', 'A private room with shared common spaces.',
           'room', 'Karachi', 'Gulshan-e-Iqbal', 'Main Road', 25000, 1, 1, 250, 'hidden', false, now())`,
        [roomId, owner],
      );
    }));

  test("property proofs are owner-scoped and separate from account verification", () =>
    inRollback(async () => {
      const [admin, owner, otherOwner] = [
        await user("admin"),
        await user("home_owner"),
        await user("home_owner"),
      ];
      const home = await property(owner);
      const proof = await doc(owner, "home_owner", "utility_bill", home);

      assert.equal(await statusOf(owner), "unverified");
      await rejects(
        "UPDATE properties SET location_verified = true, location_verified_at = now(), location_verified_by = $2 WHERE id = $1",
        [home, admin],
        /approved property document/,
      );
      await rejects(
        `INSERT INTO verification_documents
          (id, user_id, property_id, location_fingerprint, role_at_submission, document_type,
           file_url, mime_type, size_bytes, sha256)
         VALUES ($1, $2, $3, $4, 'home_owner', 'utility_bill', 'other/test', 'image/png', 10, $5)`,
        [randomUUID(), otherOwner, home, "0".repeat(64), "0".repeat(64)],
        /must belong to the listing owner/,
      );

      await review(proof, admin, "approved");
      assert.equal(await statusOf(owner), "unverified", "listing evidence cannot verify an account");
      await q(
        "UPDATE properties SET location_verified = true, location_verified_at = now(), location_verified_by = $2 WHERE id = $1",
        [home, admin],
      );
      assert.equal(
        (await q("SELECT location_verified FROM properties WHERE id = $1", [home])).rows[0].location_verified,
        true,
      );

      await review(proof, admin, "rejected");
      assert.equal(
        (await q("SELECT location_verified FROM properties WHERE id = $1", [home])).rows[0].location_verified,
        false,
        "withdrawing the last approved proof removes the public verification",
      );

      const secondHome = await property(owner);
      const secondProof = await doc(owner, "home_owner", "fard", secondHome);
      await review(secondProof, admin, "approved");
      await q(
        "UPDATE properties SET location_verified = true, location_verified_at = now(), location_verified_by = $2 WHERE id = $1",
        [secondHome, admin],
      );
      await q("UPDATE properties SET address = 'new address' WHERE id = $1", [secondHome]);
      assert.equal(
        (await q("SELECT location_verified FROM properties WHERE id = $1", [secondHome])).rows[0].location_verified,
        false,
        "changing the address invalidates the old location check",
      );
    }));

  test("owners and agents stay separate", () =>
    inRollback(async () => {
      const [owner, agent, tenant] = [await user("home_owner"), await user("agent"), await user("tenant")];

      const listing = await property(agent, "hidden", "home_owner"); // lies about its type
      assert.equal((await row(listing)).lister_type, "agent");

      await rejects(
        `INSERT INTO verification_documents (id, user_id, role_at_submission, document_type, file_url, mime_type, size_bytes, sha256)
         VALUES ($1, $2, 'home_owner', 'cnic', 'x', 'image/png', 1, $3)`,
        [randomUUID(), agent, "0".repeat(64)], /must match the account role/,
      );
      await rejects(
        `INSERT INTO verification_documents (id, user_id, role_at_submission, document_type, file_url, mime_type, size_bytes, sha256)
         VALUES ($1, $2, 'agent', 'property_deed', 'y', 'image/png', 1, $3)`,
        [randomUUID(), agent, "0".repeat(64)], /documents_type_matches_role/,
      );
      await rejects("UPDATE users SET role = 'home_owner' WHERE id = $1", [agent], /role cannot be changed/);
      await rejects(INSERT_PROPERTY, [randomUUID(), tenant, "home_owner", "hidden"], /Only home owners and agents/);
      await rejects("UPDATE users SET agency_name = 'X' WHERE id = $1", [owner], /users_agency_name_only_for_agents/);
    }));

  test("only admins can review, evidence is immutable, emails and phones are unique", () =>
    inRollback(async () => {
      const [admin, owner, tenant] = [await user("admin"), await user("home_owner"), await user("tenant")];
      const cnic = await doc(owner, "home_owner", "cnic");
      await rejects(
        "UPDATE verification_documents SET status = 'approved', reviewed_by = $2, reviewed_at = now() WHERE id = $1",
        [cnic, owner], /Only an active admin/,
      );
      await rejects("UPDATE verification_documents SET file_url = 'swapped' WHERE id = $1", [cnic], /cannot be altered/);
      await rejects(
        "UPDATE verification_documents SET status = 'rejected', reviewed_by = $2, reviewed_at = now() WHERE id = $1",
        [cnic, admin], /documents_review_fields/,
      );
      await rejects(
        `INSERT INTO users (id, full_name, email, phone, password_hash, role)
         SELECT $1, 'Copy', email, '+923009999999', 'x', 'tenant' FROM users WHERE id = $2`,
        [randomUUID(), tenant], /users_email_key/,
      );
      await rejects(
        `INSERT INTO users (id, full_name, email, phone, password_hash, role)
         SELECT $1, 'Copy', 'other@test.invalid', phone, 'x', 'tenant' FROM users WHERE id = $2`,
        [randomUUID(), tenant], /users_phone_key/,
      );
    }));

  test("suspension and takedowns remove listings from search", () =>
    inRollback(async () => {
      const [admin, agent] = [await user("admin"), await user("agent")];
      await review(await doc(agent, "agent", "cnic"), admin, "approved");
      await review(await doc(agent, "agent", "ntn_certificate"), admin, "approved");
      const home = await property(agent, "available");

      await q("UPDATE users SET account_status = 'suspended' WHERE id = $1", [agent]);
      assert.equal((await row(home)).availability_status, "hidden");
      await rejects("UPDATE properties SET availability_status = 'available' WHERE id = $1", [home], /suspended/);

      await q("UPDATE users SET account_status = 'active' WHERE id = $1", [agent]);
      await q("UPDATE properties SET blocked_reason = 'Fake photos' WHERE id = $1", [home]);
      await rejects("UPDATE properties SET availability_status = 'available' WHERE id = $1", [home], /taken down/);
    }));
});
