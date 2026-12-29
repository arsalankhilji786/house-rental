/**
 * End-to-end test of the HTTP API.
 * Needs: a migrated and seeded database, and the app running at APP_URL.
 */
import "dotenv/config";
import assert from "node:assert/strict";
import { createHash, randomInt } from "node:crypto";
import { after, before, describe, test } from "node:test";
import sharp from "sharp";
import { hashPassword } from "../src/server/auth/password.ts";

const BASE = (process.env.APP_URL ?? "http://localhost:3000").replace(/\/+$/, "");

class Browser {
  private cookie = "";

  async request(path: string, method = "GET", body?: unknown, headers: Record<string, string> = {}) {
    const isForm = body instanceof FormData;
    const res = await fetch(BASE + path, {
      method,
      redirect: "manual",
      headers: {
        ...(this.cookie && { cookie: this.cookie }),
        ...(method !== "GET" && { origin: new URL(BASE).origin }),
        ...(body && !isForm ? { "content-type": "application/json" } : {}),
        ...headers,
      },
      body: isForm ? body : body ? JSON.stringify(body) : undefined,
    });
    const set = res.headers.getSetCookie().find((c) => c.startsWith("session="));
    if (set) this.cookie = set.split(";")[0]!;
    const type = res.headers.get("content-type") ?? "";
    const data: any = type.includes("json") ? await res.json() : Buffer.from(await res.arrayBuffer());
    return { status: res.status, data, headers: res.headers, setCookie: set };
  }

  async login(email: string, password = "Password123!") {
    const res = await this.request("/api/auth/login", "POST", { email, password });
    assert.equal(res.status, 200, JSON.stringify(res.data));
    return this;
  }
}

const run = Date.now().toString(36);
const newPhone = () => `03${randomInt(1e8, 9e8)}`;
/** A different image on every run. */
const png = await sharp({
  create: { width: 800, height: 600, channels: 3, background: { r: randomInt(256), g: randomInt(256), b: randomInt(256) } },
})
  .composite([{ input: Buffer.from(`<svg width="800" height="600"><text x="40" y="80" font-size="40">${run}</text></svg>`) }])
  .png()
  .toBuffer();

const upload = (fields: Record<string, string>, data: Buffer = png, name = "scan.png") => {
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) form.set(k, v);
  form.set("file", new Blob([new Uint8Array(data)]), name);
  return form;
};

const listing = {
  title: `Test home ${run} with parking`,
  description: "A tidy test home with two bedrooms, close to shops and public transport.",
  propertyType: "house", city: "Multan", area: `Cantt ${run}`, address: "12 Private Street",
  monthlyRent: 55000, securityDeposit: 110000, advanceAmount: 55000, advanceTerms: "",
  bedrooms: 2, bathrooms: 2, areaSqFt: 900, amenities: ["parking", "gas"], latitude: 30.1978, longitude: 71.4697,
};

describe("house rental API", () => {
  const anon = new Browser();
  const admin = new Browser();
  const portalAdmin = new Browser();
  const portalAdminOtherSession = new Browser();
  const tenant = new Browser();
  const owner = new Browser();
  const stranger = new Browser();
  let limitedLoginEmail = "";
  let ownerId = "", portalAdminId = "", propertyId = "", cnicId = "", billId = "", locationProofId = "", photoKey = "", inquiryId = "";
  const portalAdminEmail = `portal-admin-${run}@example.com`;
  const portalAdminPassword = "A-portal-password-1";
  const changedAdminPassword = "A-changed-password-2";

  before(async () => {
    const appHost = new URL(BASE).hostname;
    const databaseHost = new URL(process.env.DATABASE_URL ?? "").hostname;
    const loopback = (host: string) => ["localhost", "127.0.0.1", "::1"].includes(host);
    assert.ok(loopback(appHost) && loopback(databaseHost), "API tests only run against a local app and database.");

    const { createPrisma } = await import("../src/server/prisma.ts");
    const db = createPrisma();
    try {
      const adminUser = await db.user.findUnique({
        where: { email: "admin@example.com" },
        select: { role: true, accountStatus: true },
      });
      assert.equal(adminUser?.role, "admin", "API tests require the local demo admin fixture.");
      assert.equal(adminUser?.accountStatus, "active", "The local demo admin must be active.");
      const passwordHash = await hashPassword("A-long-password-1");
      const [tenantUser, ownerUser] = await Promise.all([
        db.user.create({
          data: {
            fullName: "Test Tenant",
            email: `tenant-${run}@example.com`,
            phone: newPhone(),
            passwordHash,
            role: "tenant",
          },
          select: { id: true, email: true },
        }),
        db.user.create({
          data: {
            fullName: "Test Owner",
            email: `owner-${run}@example.com`,
            phone: newPhone(),
            passwordHash,
            role: "home_owner",
          },
          select: { id: true, email: true },
        }),
      ]);
      ownerId = ownerUser.id;
      await Promise.all([tenant.login(tenantUser.email), owner.login(ownerUser.email)]);
    } finally {
      await db.$disconnect();
    }
  });

  after(async () => {
    const { createPrisma } = await import("../src/server/prisma.ts");
    const { storage } = await import("../src/server/storage/index.ts");
    const db = createPrisma();
    try {
      if (limitedLoginEmail) {
        const keyHash = createHash("sha256").update(`login:email:${limitedLoginEmail}`).digest("hex");
        await db.$executeRaw`DELETE FROM api_rate_limits WHERE key_hash = ${keyHash}`;
      }
      const users = await db.user.findMany({
        where: { email: { contains: run } },
        select: { id: true },
      });
      if (!users.length) return;

      const userIds = users.map((user) => user.id);
      const [documents, properties] = await Promise.all([
        db.verificationDocument.findMany({
          where: { userId: { in: userIds } },
          select: { fileUrl: true },
        }),
        db.property.findMany({
          where: { listerId: { in: userIds } },
          select: { images: true },
        }),
      ]);
      await Promise.all([
        ...documents.map((document) => storage().remove("private", document.fileUrl)),
        ...properties.flatMap((property) => property.images.map((key) => storage().remove("public", key))),
      ]);
      await db.user.deleteMany({ where: { id: { in: userIds } } });
    } finally {
      await db.$disconnect();
    }
  });

  test("sign-up validates input and never creates admins", async () => {
    const base = { fullName: "Test Owner", email: `owner-${run}@example.com`, phone: newPhone(), password: "A-long-password-1" };
    assert.equal((await anon.request("/api/auth/register", "POST", { ...base, role: "admin" })).status, 400);
    assert.equal((await anon.request("/api/auth/register", "POST", { ...base, role: "tenant", agencyName: "X" })).status, 400);
    const weak = await anon.request("/api/auth/register", "POST", { ...base, role: "home_owner", password: "short" });
    assert.ok(weak.data.fields.password);
    const me = (await owner.request("/api/auth/me")).data.user;
    assert.equal(me.id, ownerId);
    assert.equal(me.verificationStatus, "unverified");
    assert.equal(me.passwordHash, undefined);
  });

  test("sign-in and cross-site protection", async () => {
    await admin.login("admin@example.com");
    await stranger.login("agent@example.com");
    assert.equal((await anon.request("/api/auth/login", "POST", { email: "admin@example.com", password: "wrong-password" })).status, 401);
    const csrf = await tenant.request("/api/auth/logout", "POST", undefined, { origin: "https://evil.example" });
    assert.equal(csrf.status, 403);
  });

  test("login attempts share a cross-instance limit and JSON bodies are bounded", async () => {
    limitedLoginEmail = `rate-limit-${run}@example.com`;
    for (let attempt = 0; attempt < 10; attempt++) {
      assert.equal((await anon.request("/api/auth/login", "POST", {
        email: limitedLoginEmail,
        password: "wrong-password",
      })).status, 401);
    }
    assert.equal((await anon.request("/api/auth/login", "POST", {
      email: limitedLoginEmail,
      password: "wrong-password",
    })).status, 429);

    const oversized = await anon.request("/api/auth/login", "POST", {
      email: "large-body@example.com",
      password: "x".repeat(70 * 1024),
    });
    assert.equal(oversized.status, 413);
  });

  test("admins can manage other admins and their own credentials safely", async () => {
    const wrongReauth = await admin.request("/api/admin/users", "POST", {
      fullName: "Portal Admin",
      email: portalAdminEmail,
      phone: newPhone(),
      password: portalAdminPassword,
      currentPassword: "wrong-password",
    });
    assert.equal(wrongReauth.status, 403);

    const created = await admin.request("/api/admin/users", "POST", {
      fullName: "Portal Admin",
      email: portalAdminEmail,
      phone: newPhone(),
      password: portalAdminPassword,
      currentPassword: "Password123!",
      role: "tenant",
    });
    assert.equal(created.status, 200, JSON.stringify(created.data));
    portalAdminId = created.data.id;
    assert.equal(created.data.role, "admin");
    assert.equal(created.data.passwordHash, undefined);
    assert.equal((await tenant.request("/api/admin/users", "POST", {
      fullName: "Unauthorized Admin",
      email: `unauthorized-${run}@example.com`,
      phone: newPhone(),
      password: portalAdminPassword,
      currentPassword: portalAdminPassword,
    })).status, 403);

    await portalAdmin.login(portalAdminEmail, portalAdminPassword);
    await portalAdminOtherSession.login(portalAdminEmail, portalAdminPassword);
    const duplicateEmail = await portalAdmin.request("/api/admin/account/profile", "PATCH", {
      fullName: "Portal Admin",
      email: "admin@example.com",
      phone: newPhone(),
    });
    assert.equal(duplicateEmail.status, 409);
    assert.ok(duplicateEmail.data.fields.email);

    const changedEmail = `portal-admin-updated-${run}@example.com`;
    const profile = await portalAdmin.request("/api/admin/account/profile", "PATCH", {
      fullName: "Updated Portal Admin",
      email: changedEmail,
      phone: newPhone(),
      role: "tenant",
    });
    assert.equal(profile.status, 200, JSON.stringify(profile.data));
    assert.equal(profile.data.fullName, "Updated Portal Admin");
    assert.equal(profile.data.email, changedEmail);
    assert.equal((await portalAdmin.request("/api/auth/me")).data.user.role, "admin");

    const wrongPassword = await portalAdmin.request("/api/admin/account/password", "PATCH", {
      currentPassword: "wrong-password",
      newPassword: changedAdminPassword,
      confirmPassword: changedAdminPassword,
    });
    assert.equal(wrongPassword.status, 403);
    const changedPassword = await portalAdmin.request("/api/admin/account/password", "PATCH", {
      currentPassword: portalAdminPassword,
      newPassword: changedAdminPassword,
      confirmPassword: changedAdminPassword,
    });
    assert.equal(changedPassword.status, 200, JSON.stringify(changedPassword.data));
    assert.ok((await portalAdmin.request("/api/auth/me")).data.user);
    assert.equal((await portalAdminOtherSession.request("/api/auth/me")).data.user, null);
    assert.equal((await anon.request("/api/auth/login", "POST", {
      email: portalAdminEmail,
      password: portalAdminPassword,
    })).status, 401);
    assert.equal((await anon.request("/api/auth/login", "POST", {
      email: changedEmail,
      password: portalAdminPassword,
    })).status, 401);

    assert.equal((await portalAdmin.request(`/api/admin/users/${portalAdminId}`, "PATCH", {
      accountStatus: "suspended",
    })).status, 403, "admins cannot suspend themselves");
    const suspended = await admin.request(`/api/admin/users/${portalAdminId}`, "PATCH", {
      accountStatus: "suspended",
    });
    assert.equal(suspended.status, 200);
    assert.equal((await portalAdmin.request("/api/auth/me")).data.user, null);
    assert.equal((await anon.request("/api/auth/login", "POST", {
      email: changedEmail,
      password: changedAdminPassword,
    })).status, 403);
    assert.equal((await admin.request(`/api/admin/users/${portalAdminId}`, "PATCH", {
      accountStatus: "active",
    })).status, 200);
    await portalAdmin.login(changedEmail, changedAdminPassword);
  });

  test("an unverified owner can draft but not publish", async () => {
    assert.equal((await tenant.request("/api/properties", "POST", listing)).status, 403);
    const made = await owner.request("/api/properties", "POST", { ...listing, listerType: "agent", availabilityStatus: "available" });
    assert.equal(made.status, 200, JSON.stringify(made.data));
    propertyId = made.data.id;

    const photo = await owner.request(`/api/properties/${propertyId}/photos`, "POST", upload({}));
    assert.equal(photo.status, 200, JSON.stringify(photo.data));
    photoKey = photo.data.key;

    assert.equal(
      (await tenant.request(`/api/admin/properties/${propertyId}/edit`, "PATCH", listing)).status,
      403,
    );
    const adminEdit = await admin.request(`/api/admin/properties/${propertyId}/edit`, "PATCH", {
      ...listing,
      title: `Admin updated home ${run} with parking`,
      monthlyRent: 56000,
    });
    assert.equal(adminEdit.status, 200, JSON.stringify(adminEdit.data));
    const extraPhoto = await admin.request(`/api/properties/${propertyId}/photos`, "POST", upload({}));
    assert.equal(extraPhoto.status, 200, JSON.stringify(extraPhoto.data));
    assert.equal(
      (await admin.request(`/api/properties/${propertyId}/photos`, "DELETE", { key: extraPhoto.data.key })).status,
      200,
    );

    const publish = await owner.request(`/api/properties/${propertyId}/availability`, "PATCH", { availabilityStatus: "available" });
    assert.equal(publish.status, 403);
    assert.equal((await anon.request(`/api/properties/${propertyId}`)).status, 404, "drafts are private");
    assert.equal((await anon.request(`/api/properties?city=Multan&area=${run}`)).data.total, 0);
  });

  test("document upload checks file type and role", async () => {
    const post = (fields: Record<string, string>, data?: Buffer) =>
      owner.request("/api/verification/documents", "POST", upload(fields, data));
    assert.equal((await post({ documentType: "agency_registration" })).status, 400);
    assert.equal((await post({ documentType: "cnic" }, Buffer.from("<script>alert(1)</script>"))).status, 400);
    assert.equal((await post({ documentType: "cnic" }, Buffer.alloc(6 * 1024 * 1024))).status, 400);

    const cnic = await post({ documentType: "cnic", documentNumber: "11111-1111111-1" });
    assert.equal(cnic.status, 200, JSON.stringify(cnic.data));
    assert.equal(cnic.data.document.fileUrl, undefined);
    cnicId = cnic.data.document.id;
    assert.equal((await post({ documentType: "cnic" })).status, 409, "one pending copy per type");
    billId = (await post({ documentType: "utility_bill" })).data.document.id;
    assert.equal((await owner.request("/api/verification/documents")).data.status, "pending");
  });

  test("property location proof needs admin review and stays separate from account verification", async () => {
    const docs = (browser: Browser, fields: Record<string, string>) =>
      browser.request("/api/verification/documents", "POST", upload(fields));
    assert.equal((await docs(owner, { documentType: "cnic", propertyId })).status, 400);
    assert.equal((await docs(stranger, { documentType: "utility_bill", propertyId })).status, 404);
    assert.equal((await admin.request(`/api/admin/properties/${propertyId}/location`, "PATCH", { verified: true })).status, 400);

    const uploaded = await docs(owner, { documentType: "utility_bill", propertyId });
    assert.equal(uploaded.status, 200, JSON.stringify(uploaded.data));
    locationProofId = uploaded.data.document.id;
    assert.equal(
      (await docs(owner, { documentType: "utility_bill", propertyId })).status,
      409,
      "only one pending proof of a type is allowed per listing",
    );
    assert.ok(
      (await owner.request("/api/verification/documents")).data.documents.every((d: any) => d.id !== locationProofId),
      "listing proofs are not mixed into the account verification tracker",
    );
    const listingPage = await owner.request(`/dashboard/listings/${propertyId}`);
    assert.equal(listingPage.status, 200);
    assert.match(listingPage.data.toString(), /Location proof uploads/);

    const reviewed = await admin.request(`/api/admin/documents/${locationProofId}`, "PATCH", { decision: "approved" });
    assert.equal(reviewed.data.verificationStatus, "pending", "property proof does not verify the account");
    const verified = await admin.request(`/api/admin/properties/${propertyId}/location`, "PATCH", { verified: true });
    assert.equal(verified.status, 200, JSON.stringify(verified.data));
    assert.equal(verified.data.locationVerified, true);
    assert.equal(
      (await owner.request(`/api/admin/properties/${propertyId}/location`, "PATCH", { verified: false })).status,
      403,
    );
  });

  test("documents are private to their owner and admins", async () => {
    const link = `/api/verification/documents/${cnicId}/link`;
    assert.equal((await anon.request(link, "POST")).status, 401);
    assert.equal((await tenant.request(link, "POST")).status, 404);
    assert.equal((await stranger.request(link, "POST")).status, 404);

    const mine = await owner.request(link, "POST");
    assert.equal(mine.status, 200, JSON.stringify(mine.data));
    const file = await owner.request(mine.data.url);
    assert.equal(file.status, 200);
    assert.ok(Buffer.compare(file.data, png) === 0, "decrypts to the original bytes");
    assert.match(file.headers.get("cache-control")!, /no-store/);

    assert.equal((await anon.request(mine.data.url)).status, 401, "a leaked link is useless without the session");
    assert.equal((await stranger.request(mine.data.url)).status, 403);
    assert.equal((await owner.request(mine.data.url.replace(/signature=.{5}/, "signature=AAAAA"))).status, 403);
    assert.equal((await owner.request(mine.data.url.replace(/expires=\d+/, "expires=9999999999"))).status, 403);
    assert.equal((await admin.request(link, "POST")).status, 200);
    assert.equal((await anon.request(`/api/media/documents/${ownerId}/${cnicId}.png`)).status, 404);
  });

  test("admin review: re-upload, approve, then publishing works", async () => {
    assert.equal((await owner.request(`/api/admin/documents/${cnicId}`, "PATCH", { decision: "approved" })).status, 403);
    const queue = await admin.request("/api/admin/verifications");
    const applicant = queue.data.applicants.find((a: any) => a.id === ownerId);
    assert.equal(applicant.documents.find((d: any) => d.id === cnicId).documentNumber, "11111-1111111-1");
    assert.equal(applicant.passwordHash, undefined);
    assert.ok(applicant.documents.every((d: any) => d.usedByAnotherAccount === false));

    // The same file arriving from a second account is flagged for the admin.
    const copycat = new Browser();
    await copycat.request("/api/auth/register", "POST", {
      role: "home_owner", fullName: "Copy Cat", email: `copy-${run}@example.com`, phone: newPhone(), password: "A-long-password-1",
    });
    await copycat.request("/api/verification/documents", "POST", upload({ documentType: "cnic" }));
    const flagged = (await admin.request("/api/admin/verifications")).data.applicants.find((a: any) => a.fullName === "Copy Cat" && a.email.includes(run));
    assert.equal(flagged.documents[0].usedByAnotherAccount, true);

    const decide = (id: string, body: object) => admin.request(`/api/admin/documents/${id}`, "PATCH", body);
    assert.equal((await decide(billId, { decision: "rejected" })).status, 400, "a reason is required");
    assert.equal((await decide(cnicId, { decision: "approved" })).data.verificationStatus, "pending");
    assert.equal((await decide(cnicId, { decision: "approved" })).status, 409);
    assert.equal((await decide(billId, { decision: "reupload_requested", reason: "Address is cut off" })).data.verificationStatus, "rejected");

    const again = await owner.request("/api/verification/documents", "POST", upload({ documentType: "utility_bill" }));
    billId = again.data.document.id;
    assert.equal((await decide(billId, { decision: "approved" })).data.verificationStatus, "verified");

    const publish = await owner.request(`/api/properties/${propertyId}/availability`, "PATCH", { availabilityStatus: "available" });
    assert.equal(publish.status, 200, JSON.stringify(publish.data));
  });

  test("tenants can cancel pending and confirmed viewings at least 24 hours ahead", async () => {
    const pakistanLocalStartAt = (offsetMs: number) =>
      new Date(Date.now() + offsetMs + 5 * 60 * 60 * 1000).toISOString().slice(0, 16);
    const createRequest = async (offsetMs: number) => {
      const slot = await owner.request(`/api/properties/${propertyId}/viewing-slots`, "POST", {
        startAt: pakistanLocalStartAt(offsetMs),
      });
      assert.equal(slot.status, 200, JSON.stringify(slot.data));
      const request = await tenant.request("/api/viewing-requests", "POST", { slotId: slot.data.id });
      assert.equal(request.status, 200, JSON.stringify(request.data));
      return { slotId: slot.data.id as string, requestId: request.data.id as string };
    };

    const pending = await createRequest(36 * 60 * 60 * 1000);
    assert.equal((await anon.request(`/api/viewing-requests/${pending.requestId}`, "DELETE")).status, 401);
    assert.equal((await owner.request(`/api/viewing-requests/${pending.requestId}`, "DELETE")).status, 403);
    assert.equal((await stranger.request(`/api/viewing-requests/${pending.requestId}`, "DELETE")).status, 403);
    assert.equal((await tenant.request(`/api/viewing-requests/${pending.requestId}`, "DELETE")).status, 200);
    assert.equal((await owner.request(`/api/properties/${propertyId}/viewing-slots`)).data.items
      .find((slot: { id: string }) => slot.id === pending.slotId)?.status, "available");
    assert.equal((await tenant.request("/api/viewing-requests")).data.items
      .find((request: { id: string }) => request.id === pending.requestId)?.status, "cancelled");

    const confirmed = await createRequest(48 * 60 * 60 * 1000);
    assert.equal((await owner.request(`/api/viewing-requests/${confirmed.requestId}`, "PATCH", {
      decision: "confirm",
    })).status, 200);
    assert.equal((await tenant.request(`/api/viewing-requests/${confirmed.requestId}`, "DELETE")).status, 200);
    assert.equal((await owner.request(`/api/properties/${propertyId}/viewing-slots`)).data.items
      .find((slot: { id: string }) => slot.id === confirmed.slotId)?.status, "available");

    const insideWindow = await createRequest(23 * 60 * 60 * 1000);
    assert.equal((await tenant.request(`/api/viewing-requests/${insideWindow.requestId}`, "DELETE")).status, 409);
    assert.equal((await owner.request(`/api/properties/${propertyId}/viewing-slots`)).data.items
      .find((slot: { id: string }) => slot.id === insideWindow.slotId)?.status, "requested");
  });

  test("search and filters", async () => {
    const find = async (query: string) => (await anon.request(`/api/properties?${query}`)).data;
    const mine = `city=Multan&area=${run.toUpperCase()}`;
    assert.equal((await find(mine)).total, 1);
    assert.equal((await find(`${mine}&lister=owner`)).total, 1);
    assert.equal((await find(`${mine}&minRent=60000`)).total, 0);
    assert.equal((await find(`${mine}&maxRent=55000&bedrooms=2&type=house&amenities=gas&amenities=parking`)).total, 1);
    assert.equal((await find(`${mine}&amenities=lift`)).total, 0);
    assert.equal((await find(`${mine}&bedrooms=3`)).total, 0);
    assert.ok((await find("bedrooms=abc&page=-4&lister=zzz")).total > 0, "junk filters are ignored");

    const owners = await find("lister=owner");
    assert.ok(owners.items.every((p: any) => p.listerType === "home_owner"));
    assert.ok((await find("")).items.some((p: any) => p.listerType === "agent"));
    const ownListing = (await find("")).items.find((p: any) => p.id === propertyId);
    assert.equal(ownListing?.locationVerified, true);
    assert.equal(ownListing?.securityDeposit, listing.securityDeposit);
    assert.equal(ownListing?.advanceAmount, listing.advanceAmount);
  });

  test("contact details need a signed-in tenant", async () => {
    const publicView = (await anon.request(`/api/properties/${propertyId}`)).data;
    assert.equal(publicView.address, null);
    assert.equal(publicView.location, null);
    assert.equal(publicView.listerType, "home_owner");
    assert.equal(publicView.locationVerified, true);
    const tenantView = (await tenant.request(`/api/properties/${propertyId}`)).data;
    assert.equal(tenantView.address, null, "signed-in tenants cannot read the exact address");
    assert.equal(tenantView.location, null, "signed-in tenants cannot read exact coordinates");
    const agentView = (await stranger.request(`/api/properties/${propertyId}`)).data;
    assert.equal(agentView.address, null, "other listers cannot read the exact address");
    assert.equal(agentView.location, null, "other listers cannot read exact coordinates");
    const ownerView = (await owner.request(`/api/properties/${propertyId}`)).data;
    assert.equal(ownerView.address, "12 Private Street", "the lister can access their own address");
    assert.deepEqual(ownerView.location, { lat: 30.1978, lng: 71.4697 });
    const adminView = (await admin.request(`/api/properties/${propertyId}`)).data;
    assert.equal(adminView.address, "12 Private Street", "admins can access listing details for moderation");
    assert.deepEqual(adminView.location, { lat: 30.1978, lng: 71.4697 });
    const everything = JSON.stringify([publicView, (await anon.request("/api/properties")).data]);
    assert.doesNotMatch(everything, /@example\.com|\+92\d{9}|Private Street|passwordHash/);

    const url = `/api/properties/${propertyId}/contact`;
    assert.equal((await anon.request(url, "POST")).status, 401);
    assert.equal((await stranger.request(url, "POST")).status, 403);
    const contact = await tenant.request(url, "POST");
    assert.equal(contact.status, 200);
    assert.match(contact.data.whatsappUrl, /^https:\/\/wa\.me\/92\d+\?text=/);
    assert.equal((await tenant.request(`/api/properties/${propertyId}`)).data.address, null);
  });

  test("inquiries and replies", async () => {
    const body = { propertyId, message: "Is this still available?", contactShared: false };
    assert.equal((await anon.request("/api/inquiries", "POST", body)).status, 401);
    assert.equal((await stranger.request("/api/inquiries", "POST", body)).status, 403);
    const sent = await tenant.request("/api/inquiries", "POST", { ...body, receiverId: ownerId });
    assert.equal(sent.status, 200, JSON.stringify(sent.data));
    inquiryId = sent.data.id;
    assert.equal((await tenant.request("/api/inquiries", "POST", body)).status, 409);

    const inbox = (await owner.request("/api/inquiries")).data.items;
    assert.equal(inbox[0].status, "unread");
    assert.equal(inbox[0].tenantContact, null, "contact not shared");
    assert.doesNotMatch(JSON.stringify(inbox), /tenant-.*@example\.com/);

    assert.equal((await stranger.request(`/api/inquiries/${inquiryId}/replies`, "POST", { message: "hi" })).status, 404);
    assert.equal((await owner.request(`/api/inquiries/${inquiryId}/read`, "PATCH")).status, 200);
    assert.equal((await owner.request(`/api/inquiries/${inquiryId}/replies`, "POST", { message: "Yes, visit Sunday." })).status, 200);
    const mine = (await tenant.request("/api/inquiries")).data.items[0];
    assert.equal(mine.status, "replied");
    assert.equal(mine.replies.length, 1);
  });

  test("other people cannot change a listing", async () => {
    assert.equal((await stranger.request(`/api/properties/${propertyId}`, "PATCH", listing)).status, 404);
    assert.equal((await stranger.request(`/api/properties/${propertyId}`, "DELETE")).status, 404);
    assert.equal((await stranger.request(`/api/properties/${propertyId}/photos`, "DELETE", { key: photoKey })).status, 404);
    assert.equal((await anon.request("/api/properties/not-a-uuid")).status, 404);
    assert.equal((await owner.request(`/api/properties/${propertyId}`, "PATCH", { ...listing, monthlyRent: 58000 })).status, 200);
    assert.equal(
      (await owner.request(`/api/properties/${propertyId}`, "PATCH", {
        ...listing,
        monthlyRent: 58000,
        address: "14 New Private Street",
      })).status,
      200,
    );
    assert.equal((await anon.request(`/api/properties/${propertyId}`)).data.locationVerified, false);
    assert.equal(
      (await admin.request(`/api/admin/properties/${propertyId}/location`, "PATCH", { verified: true })).status,
      400,
      "old proof cannot verify an edited location",
    );
    const replacement = await owner.request(
      "/api/verification/documents",
      "POST",
      upload({ documentType: "utility_bill", propertyId }),
    );
    assert.equal(replacement.status, 200, JSON.stringify(replacement.data));
    assert.equal(
      (await admin.request(`/api/admin/documents/${replacement.data.document.id}`, "PATCH", { decision: "approved" })).status,
      200,
    );
    assert.equal(
      (await admin.request(`/api/admin/properties/${propertyId}/location`, "PATCH", { verified: true })).status,
      200,
    );
    assert.equal((await anon.request(`/api/properties/${propertyId}`)).data.locationVerified, true);
    assert.equal((await owner.request(`/api/properties/${propertyId}/photos`, "DELETE", { key: photoKey })).status, 409);
    const media = await anon.request(`/api/media/${photoKey}`);
    assert.equal(media.headers.get("content-type"), "image/webp");
  });

  test("admins can issue a temporary password and users must replace it before continuing", async () => {
    const changePassword = async (browser: Browser, currentPassword: string, newPassword: string) => {
      const samePassword = await browser.request("/api/auth/change-temporary-password", "POST", {
        password: currentPassword,
        confirmPassword: currentPassword,
      });
      assert.equal(samePassword.status, 403, "the temporary password cannot be kept as the permanent one");

      const changed = await browser.request("/api/auth/change-temporary-password", "POST", {
        password: newPassword,
        confirmPassword: newPassword,
      });
      assert.equal(changed.status, 200, JSON.stringify(changed.data));
      assert.equal((await browser.request("/api/auth/me")).data.user.mustChangePassword, false);
    };

    const ownerTemporaryPassword = (await admin.request(
      `/api/admin/users/${ownerId}/temporary-password`,
      "POST",
    )).data.temporaryPassword;
    assert.match(ownerTemporaryPassword, /^[A-Za-z0-9_-]{32}$/);
    assert.equal((await owner.request("/api/auth/me")).data.user, null, "issuing it signs out old sessions");
    const ownerLogin = await owner.request("/api/auth/login", "POST", {
      email: `owner-${run}@example.com`,
      password: ownerTemporaryPassword,
    });
    assert.equal(ownerLogin.status, 200, JSON.stringify(ownerLogin.data));
    assert.equal(ownerLogin.data.mustChangePassword, true);
    assert.equal((await owner.request("/api/properties/mine")).status, 403);
    assert.equal((await owner.request("/dashboard/listings")).status, 307);
    await changePassword(owner, ownerTemporaryPassword, `Owner-new-password-${run}-A1`);
    assert.equal((await owner.request("/api/properties/mine")).status, 200);
    assert.equal((await anon.request("/api/auth/login", "POST", {
      email: `owner-${run}@example.com`,
      password: ownerTemporaryPassword,
    })).status, 401);

    const tenantTemporaryPassword = (await admin.request(
      `/api/admin/users/${(await tenant.request("/api/auth/me")).data.user.id}/temporary-password`,
      "POST",
    )).data.temporaryPassword;
    const tenantLogin = await tenant.request("/api/auth/login", "POST", {
      email: `tenant-${run}@example.com`,
      password: tenantTemporaryPassword,
    });
    assert.equal(tenantLogin.status, 200, JSON.stringify(tenantLogin.data));
    assert.equal(tenantLogin.data.mustChangePassword, true);
    assert.equal((await tenant.request("/api/favorites")).status, 403);
    await changePassword(tenant, tenantTemporaryPassword, `Tenant-new-password-${run}-A1`);
    assert.equal((await tenant.request("/api/favorites")).status, 200);
  });

  test("reports, takedown, suspension and revocation", async () => {
    assert.equal((await tenant.request(`/api/properties/${propertyId}/report`, "POST", { reason: "fake_listing" })).status, 200);
    assert.equal((await tenant.request(`/api/properties/${propertyId}/report`, "POST", { reason: "other" })).status, 409);
    const flags = await admin.request("/admin/flags");
    assert.match(flags.data.toString(), new RegExp(run));

    const takedown = await admin.request(`/api/admin/properties/${propertyId}`, "PATCH", { blockedReason: "Photos do not match" });
    assert.equal(takedown.status, 200);
    assert.equal((await anon.request(`/api/properties/${propertyId}`)).status, 404);
    const publish = () => owner.request(`/api/properties/${propertyId}/availability`, "PATCH", { availabilityStatus: "available" });
    assert.equal((await publish()).status, 403);
    await admin.request(`/api/admin/properties/${propertyId}`, "PATCH", { blockedReason: "" });
    assert.equal((await publish()).status, 200);

    // Withdrawing an approval hides the listing at once.
    const revoke = await admin.request(`/api/admin/documents/${billId}`, "PATCH", { decision: "rejected", reason: "Bill was edited" });
    assert.equal(revoke.data.verificationStatus, "rejected");
    assert.equal((await anon.request(`/api/properties/${propertyId}`)).status, 404);

    assert.equal((await admin.request(`/api/admin/users/${ownerId}`, "PATCH", { accountStatus: "suspended" })).status, 200);
    assert.equal((await owner.request("/api/auth/me")).data.user, null);
  });

  test("pages respect roles", async () => {
    for (const path of ["/", "/?lister=owner", "/login", "/register"]) {
      assert.equal((await anon.request(path)).status, 200, path);
    }
    for (const path of ["/dashboard", "/admin", "/admin/users", "/admin/listings", "/dashboard/listings"]) {
      assert.equal((await anon.request(path)).status, 307, path);
    }
    for (const path of ["/admin", "/admin/flags", "/admin/users", "/admin/listings", `/admin/users/${ownerId}`]) {
      assert.equal((await admin.request(path)).status, 200, path);
      assert.equal((await tenant.request(path)).status, 307, path);
    }
    assert.equal((await admin.request(`/admin/listings/${propertyId}/edit`)).status, 200);
    assert.equal((await tenant.request(`/admin/listings/${propertyId}/edit`)).status, 307);
    assert.equal((await tenant.request("/dashboard")).status, 200);
    assert.equal((await tenant.request("/dashboard/inquiries")).status, 200);
    assert.equal((await stranger.request("/dashboard/verification")).status, 200);
    assert.equal((await stranger.request("/dashboard/listings/new")).status, 200);
    assert.equal((await owner.request(`/dashboard/listings/${propertyId}`)).status, 307,
      "a suspended owner's session is redirected to sign-in");
    const allListings = await admin.request("/admin/listings");
    assert.equal(allListings.status, 200);
    assert.match(allListings.data.toString(), new RegExp(listing.title));
    await tenant.request("/api/auth/logout", "POST");
    assert.equal((await tenant.request("/api/inquiries")).status, 401);
  });
});
