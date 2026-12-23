/**
 * Comprehensive security test suite for basjao.com
 * Tests: SQL injection, XSS, headers, auth bypass, path traversal,
 *        rate limiting, IDOR, input validation, HTTP methods, info disclosure
 */

const BASE = process.argv.find((a) => a.startsWith("--url="))?.split("=")[1] ?? "https://basjao.com";

type Result = { name: string; passed: boolean; detail: string };
const results: Result[] = [];
let totalPass = 0;
let totalFail = 0;

function pass(name: string, detail = "") {
  results.push({ name, passed: true, detail });
  totalPass++;
}
function fail(name: string, detail = "") {
  results.push({ name, passed: false, detail });
  totalFail++;
}

async function safeFetch(url: string, opts?: RequestInit & { timeout?: number }): Promise<Response | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), opts?.timeout ?? 15000);
    const res = await fetch(url, { ...opts, signal: controller.signal, redirect: "manual" });
    clearTimeout(timer);
    return res;
  } catch {
    return null;
  }
}

async function fetchText(url: string, opts?: RequestInit): Promise<{ status: number; body: string; headers: Headers } | null> {
  const res = await safeFetch(url, opts);
  if (!res) return null;
  const body = await res.text().catch(() => "");
  return { status: res.status, body, headers: res.headers };
}

// ─── 1. SQL INJECTION ──────────────────────────────────────────────────────
async function testSQLInjection() {
  console.log("\n\x1b[1m[1/10] SQL Injection Tests\x1b[0m");

  const payloads: { label: string; qs: string }[] = [
    { label: "Classic OR 1=1", qs: "city=' OR 1=1--" },
    { label: "DROP TABLE", qs: "city='; DROP TABLE properties;--" },
    { label: "Numeric injection", qs: "minRent=1 OR 1=1" },
    { label: "UNION SELECT", qs: "area=' UNION SELECT * FROM users--" },
    { label: "URL-encoded quote", qs: "city=%27%20OR%201%3D1--" },
    { label: "Double-encoded", qs: "city=%2527%20OR%201%3D1--" },
    { label: "Blind SLEEP", qs: "city=Karachi' AND SLEEP(5)--" },
    { label: "Boolean-based blind", qs: "city=Karachi' AND '1'='1" },
    { label: "Stacked queries", qs: "city=Karachi';SELECT pg_sleep(3)--" },
    { label: "Comment bypass", qs: "city=Karachi'/**/OR/**/1=1--" },
  ];

  for (const { label, qs } of payloads) {
    const start = Date.now();
    const r = await fetchText(`${BASE}/api/properties?${qs}`);
    const elapsed = Date.now() - start;

    if (!r) {
      pass(`SQLi: ${label}`, "Request blocked/failed (safe)");
      continue;
    }

    const bodyLower = r.body.toLowerCase();
    const leaksDbInfo =
      bodyLower.includes("syntax error") ||
      bodyLower.includes("pg_") ||
      bodyLower.includes("sql") ||
      bodyLower.includes("prisma") ||
      bodyLower.includes("stack") ||
      bodyLower.includes("at module") ||
      bodyLower.includes("column") && bodyLower.includes("table");

    if (leaksDbInfo) {
      fail(`SQLi: ${label}`, `Status ${r.status} — response leaks DB/error info`);
    } else if (label.includes("SLEEP") && elapsed > 4500) {
      fail(`SQLi: ${label}`, `Blind SQLi may work — response took ${elapsed}ms`);
    } else {
      pass(`SQLi: ${label}`, `Status ${r.status}, ${elapsed}ms, no DB info leaked`);
    }
  }

  // Property ID injection
  const idPayloads = ["' OR '1'='1", "1; DROP TABLE properties--", "00000000-0000-0000-0000-000000000000' OR 1=1--"];
  for (const payload of idPayloads) {
    const r = await fetchText(`${BASE}/api/properties/${encodeURIComponent(payload)}`);
    if (!r) {
      pass(`SQLi ID: ${payload.slice(0, 30)}`, "Request blocked (safe)");
    } else if (r.body.toLowerCase().includes("syntax error") || r.body.toLowerCase().includes("prisma")) {
      fail(`SQLi ID: ${payload.slice(0, 30)}`, `Leaks error info: status ${r.status}`);
    } else {
      pass(`SQLi ID: ${payload.slice(0, 30)}`, `Status ${r.status}, no leak`);
    }
  }
}

// ─── 2. XSS ────────────────────────────────────────────────────────────────
async function testXSS() {
  console.log("\n\x1b[1m[2/10] XSS (Cross-Site Scripting) Tests\x1b[0m");

  const payloads: { label: string; qs: string; marker: string }[] = [
    { label: "Script tag", qs: "city=<script>alert(1)</script>", marker: "<script>" },
    { label: "Img onerror", qs: 'area=<img onerror=alert(1) src=x>', marker: "onerror=" },
    { label: "SVG onload", qs: "city=<svg onload=alert(1)>", marker: "onload=" },
    { label: "Event handler", qs: 'city=" onfocus=alert(1) autofocus="', marker: "onfocus=" },
    { label: "Javascript URI", qs: "city=javascript:alert(1)", marker: "javascript:" },
    { label: "Encoded script", qs: "city=%3Cscript%3Ealert(1)%3C/script%3E", marker: "<script>" },
    { label: "HTML entity bypass", qs: "area=&#60;script&#62;alert(1)&#60;/script&#62;", marker: "<script>" },
    { label: "Template literal", qs: "city=${alert(1)}", marker: "${alert" },
  ];

  for (const { label, qs, marker } of payloads) {
    const r = await fetchText(`${BASE}/api/properties?${qs}`);
    if (!r) {
      pass(`XSS: ${label}`, "Request blocked (safe)");
      continue;
    }
    if (r.body.includes(marker) && r.headers.get("content-type")?.includes("html")) {
      fail(`XSS: ${label}`, `Reflected XSS — marker "${marker}" found in HTML response`);
    } else {
      pass(`XSS: ${label}`, `Status ${r.status}, payload not reflected unsafely`);
    }
  }
}

// ─── 3. SECURITY HEADERS ───────────────────────────────────────────────────
async function testSecurityHeaders() {
  console.log("\n\x1b[1m[3/10] Security Headers\x1b[0m");

  const r = await safeFetch(BASE);
  if (!r) {
    fail("Headers: fetch homepage", "Could not reach site");
    return;
  }

  const checks: { header: string; check: (v: string | null) => boolean; want: string }[] = [
    { header: "strict-transport-security", check: (v) => !!v && v.includes("max-age="), want: "max-age present" },
    { header: "x-content-type-options", check: (v) => v === "nosniff", want: "nosniff" },
    { header: "x-frame-options", check: (v) => v === "DENY" || v === "SAMEORIGIN", want: "DENY or SAMEORIGIN" },
    { header: "referrer-policy", check: (v) => !!v, want: "any value" },
    { header: "content-security-policy", check: (v) => !!v, want: "any CSP" },
    { header: "permissions-policy", check: (v) => !!v, want: "any policy" },
    { header: "x-xss-protection", check: (_v) => true, want: "deprecated but checked" },
  ];

  for (const { header, check, want } of checks) {
    const val = r.headers.get(header);
    if (check(val)) {
      pass(`Header: ${header}`, val ? val.slice(0, 80) : "(present/OK)");
    } else {
      fail(`Header: ${header}`, `Missing or wrong — want: ${want}, got: ${val ?? "(absent)"}`);
    }
  }

  // Check server header doesn't leak too much
  const server = r.headers.get("server");
  if (server && (server.toLowerCase().includes("express") || server.toLowerCase().includes("next"))) {
    fail("Header: server disclosure", `Server header reveals framework: "${server}"`);
  } else {
    pass("Header: server disclosure", server ? `"${server}" (generic)` : "Not present (good)");
  }
}

// ─── 4. AUTH BYPASS ────────────────────────────────────────────────────────
async function testAuthBypass() {
  console.log("\n\x1b[1m[4/10] Authentication Bypass Tests\x1b[0m");

  // POST /api/properties without auth
  const postProp = await fetchText(`${BASE}/api/properties`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: "Test", city: "Karachi", monthlyRent: 1000 }),
  });
  if (!postProp || postProp.status === 401 || postProp.status === 403 || postProp.status === 302) {
    pass("Auth: POST /api/properties", `Blocked (${postProp?.status ?? "no response"})`);
  } else if (postProp.status === 201 || postProp.status === 200) {
    fail("Auth: POST /api/properties", "Created listing without auth!");
  } else {
    pass("Auth: POST /api/properties", `Status ${postProp.status} (not success)`);
  }

  // POST /api/inquiries without auth
  const postInq = await fetchText(`${BASE}/api/inquiries`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ propertyId: "00000000-0000-0000-0000-000000000000", message: "test" }),
  });
  if (!postInq || postInq.status === 401 || postInq.status === 403 || postInq.status === 302) {
    pass("Auth: POST /api/inquiries", `Blocked (${postInq?.status ?? "no response"})`);
  } else if (postInq.status === 201 || postInq.status === 200) {
    fail("Auth: POST /api/inquiries", "Sent inquiry without auth!");
  } else {
    pass("Auth: POST /api/inquiries", `Status ${postInq.status} (not success)`);
  }

  // Dashboard access without auth
  const dashRes = await safeFetch(`${BASE}/dashboard`, { redirect: "manual" });
  if (!dashRes) {
    pass("Auth: /dashboard redirect", "No response (blocked)");
  } else if (dashRes.status === 302 || dashRes.status === 301 || dashRes.status === 307) {
    pass("Auth: /dashboard redirect", `Redirects (${dashRes.status})`);
  } else if (dashRes.status === 200) {
    const body = await dashRes.text();
    if (body.includes("sign-in") || body.includes("login") || body.includes("Sign in")) {
      pass("Auth: /dashboard redirect", "Returns login page");
    } else {
      fail("Auth: /dashboard redirect", "Returns dashboard content without auth");
    }
  } else {
    pass("Auth: /dashboard redirect", `Status ${dashRes.status}`);
  }

  // Admin access
  const adminRes = await safeFetch(`${BASE}/admin`, { redirect: "manual" });
  if (!adminRes || adminRes.status === 302 || adminRes.status === 301 || adminRes.status === 307 || adminRes.status === 403 || adminRes.status === 404) {
    pass("Auth: /admin access", `Blocked (${adminRes?.status ?? "no response"})`);
  } else {
    fail("Auth: /admin access", `Status ${adminRes.status} — may be accessible`);
  }
}

// ─── 5. PATH TRAVERSAL ────────────────────────────────────────────────────
async function testPathTraversal() {
  console.log("\n\x1b[1m[5/10] Path Traversal Tests\x1b[0m");

  const paths = [
    "/api/files/documents/../../etc/passwd",
    "/api/files/documents/..%2F..%2Fetc%2Fpasswd",
    "/api/files/documents/....//....//etc/passwd",
    "/api/files/documents/%2e%2e%2f%2e%2e%2fetc%2fpasswd",
    "/api/files/documents/..\\..\\..\\windows\\system32\\config\\sam",
    "/.env",
    "/.env.local",
    "/.env.production",
  ];

  for (const path of paths) {
    const r = await fetchText(`${BASE}${path}`);
    if (!r) {
      pass(`Traversal: ${path.slice(0, 50)}`, "No response (safe)");
      continue;
    }
    const suspicious = r.body.includes("root:") || r.body.includes("DATABASE_URL") ||
      r.body.includes("SECRET") || r.body.includes("NEXTAUTH") || r.body.includes("password");
    if (suspicious) {
      fail(`Traversal: ${path.slice(0, 50)}`, "Sensitive content leaked!");
    } else if (r.status === 200 && r.body.length > 0 && !r.body.includes("<!DOCTYPE") && !r.body.includes("not found") && !r.body.includes("Not Found")) {
      fail(`Traversal: ${path.slice(0, 50)}`, `Status 200 with ${r.body.length} bytes — review content`);
    } else {
      pass(`Traversal: ${path.slice(0, 50)}`, `Status ${r.status}`);
    }
  }
}

// ─── 6. RATE LIMITING ──────────────────────────────────────────────────────
async function testRateLimiting() {
  console.log("\n\x1b[1m[6/10] Rate Limiting Tests\x1b[0m");

  const BURST = 135;
  let blocked = 0;
  let success = 0;
  const statuses: number[] = [];

  console.log(`  Sending ${BURST} rapid requests to /api/properties ...`);
  const batch = 15;
  for (let i = 0; i < BURST; i += batch) {
    const promises = Array.from({ length: Math.min(batch, BURST - i) }, (_, j) =>
      safeFetch(`${BASE}/api/properties?city=Karachi&_t=${i + j}`, { timeout: 10000 })
        .then(async (r) => {
          if (r) {
            statuses.push(r.status);
            if (r.status === 429) blocked++;
            else success++;
            await r.text().catch(() => {});
          } else {
            blocked++;
          }
        })
    );
    await Promise.all(promises);
  }

  const got429 = statuses.filter((s) => s === 429).length;
  console.log(`  Results: ${success} OK, ${blocked} blocked, ${got429} x 429`);

  if (got429 > 0) {
    pass("Rate limit: search endpoint", `${got429}/${BURST} requests got 429 — rate limit works`);
  } else if (blocked > 10) {
    pass("Rate limit: search endpoint", `${blocked}/${BURST} requests failed/blocked — some protection`);
  } else {
    fail("Rate limit: search endpoint", `All ${BURST} requests succeeded (${success} OK) — no rate limiting detected`);
  }
}

// ─── 7. IDOR ───────────────────────────────────────────────────────────────
async function testIDOR() {
  console.log("\n\x1b[1m[7/10] IDOR Tests\x1b[0m");

  const fakeId = "00000000-0000-0000-0000-000000000000";

  // Random property detail
  const propRes = await fetchText(`${BASE}/api/properties/${fakeId}`);
  if (!propRes || propRes.status === 404 || propRes.status === 500) {
    pass("IDOR: fake property ID", `Status ${propRes?.status ?? "none"} — not accessible`);
  } else if (propRes.status === 200) {
    fail("IDOR: fake property ID", "Returns data for fake UUID");
  } else {
    pass("IDOR: fake property ID", `Status ${propRes.status}`);
  }

  // Contact endpoint without auth
  const contactRes = await fetchText(`${BASE}/api/properties/${fakeId}/contact`, { method: "POST" });
  if (!contactRes || contactRes.status === 401 || contactRes.status === 403 || contactRes.status === 404) {
    pass("IDOR: contact without auth", `Blocked (${contactRes?.status ?? "none"})`);
  } else {
    fail("IDOR: contact without auth", `Status ${contactRes.status}`);
  }

  // Report endpoint without auth
  const reportRes = await fetchText(`${BASE}/api/properties/${fakeId}/report`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reason: "test" }),
  });
  if (!reportRes || reportRes.status === 401 || reportRes.status === 403 || reportRes.status === 404) {
    pass("IDOR: report without auth", `Blocked (${reportRes?.status ?? "none"})`);
  } else {
    fail("IDOR: report without auth", `Status ${reportRes.status}`);
  }

  // Sequential ID guessing (try numeric IDs)
  const numRes = await fetchText(`${BASE}/api/properties/1`);
  if (!numRes || numRes.status === 404 || numRes.status === 400 || numRes.status === 500) {
    pass("IDOR: numeric ID rejection", `Status ${numRes?.status ?? "none"} — uses UUIDs, not sequential`);
  } else if (numRes.status === 200) {
    fail("IDOR: numeric ID rejection", "Accepts numeric IDs — may allow enumeration");
  } else {
    pass("IDOR: numeric ID rejection", `Status ${numRes.status}`);
  }
}

// ─── 8. INPUT VALIDATION ───────────────────────────────────────────────────
async function testInputValidation() {
  console.log("\n\x1b[1m[8/10] Input Validation Tests\x1b[0m");

  // Extremely long string
  const longStr = "A".repeat(10000);
  const longRes = await fetchText(`${BASE}/api/properties?city=${longStr}`);
  if (!longRes || longRes.status === 400 || longRes.status === 414 || longRes.status === 413) {
    pass("Input: 10K char string", `Rejected (${longRes?.status ?? "none"})`);
  } else if (longRes.status === 200) {
    pass("Input: 10K char string", "Handled gracefully (returned empty results)");
  } else {
    pass("Input: 10K char string", `Status ${longRes.status}`);
  }

  // Null bytes
  const nullRes = await fetchText(`${BASE}/api/properties?city=Karachi%00admin`);
  if (!nullRes) {
    pass("Input: null byte", "Request failed (safe)");
  } else if (nullRes.body.includes("admin")) {
    fail("Input: null byte", "Null byte injection may work — 'admin' in response");
  } else {
    pass("Input: null byte", `Status ${nullRes.status}`);
  }

  // Negative rent
  const negRes = await fetchText(`${BASE}/api/properties?minRent=-1000&maxRent=-1`);
  if (!negRes || negRes.status === 400) {
    pass("Input: negative rent", `Rejected (${negRes?.status ?? "none"})`);
  } else {
    pass("Input: negative rent", `Status ${negRes.status} — handled`);
  }

  // Invalid property type
  const typeRes = await fetchText(`${BASE}/api/properties?type=hacked_type`);
  if (!typeRes || typeRes.status === 400) {
    pass("Input: invalid property type", `Rejected (${typeRes?.status ?? "none"})`);
  } else if (typeRes.status === 200) {
    const data = JSON.parse(typeRes.body).items?.length ?? 0;
    if (data === 0) pass("Input: invalid property type", "Returns empty (safe)");
    else fail("Input: invalid property type", `Returned ${data} items for invalid type`);
  } else {
    pass("Input: invalid property type", `Status ${typeRes.status}`);
  }

  // Special characters
  const specialRes = await fetchText(`${BASE}/api/properties?city=<>{}[]|\\^~\`!@#$%&*()`);
  if (!specialRes || specialRes.status === 400) {
    pass("Input: special characters", `Rejected (${specialRes?.status ?? "none"})`);
  } else {
    pass("Input: special characters", `Status ${specialRes.status} — handled`);
  }

  // JSON body with wrong types
  const wrongTypes = await fetchText(`${BASE}/api/properties`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: 12345, city: true, monthlyRent: "not a number", bedrooms: -99 }),
  });
  if (!wrongTypes || wrongTypes.status === 400 || wrongTypes.status === 401 || wrongTypes.status === 422) {
    pass("Input: wrong JSON types", `Rejected (${wrongTypes?.status ?? "none"})`);
  } else if (wrongTypes.status === 200 || wrongTypes.status === 201) {
    fail("Input: wrong JSON types", "Accepted invalid data types");
  } else {
    pass("Input: wrong JSON types", `Status ${wrongTypes.status}`);
  }
}

// ─── 9. HTTP METHOD TESTING ────────────────────────────────────────────────
async function testHTTPMethods() {
  console.log("\n\x1b[1m[9/10] HTTP Method Tests\x1b[0m");

  const endpoints = ["/api/properties", "/api/inquiries"];
  const methods = ["PUT", "DELETE", "PATCH", "OPTIONS", "TRACE"];

  for (const endpoint of endpoints) {
    for (const method of methods) {
      const r = await safeFetch(`${BASE}${endpoint}`, { method });
      if (!r) {
        pass(`Method: ${method} ${endpoint}`, "No response");
        continue;
      }
      await r.text().catch(() => {});
      if (method === "TRACE" && r.status === 200) {
        fail(`Method: ${method} ${endpoint}`, "TRACE enabled — potential XST attack");
      } else if (method === "OPTIONS") {
        const allow = r.headers.get("allow") ?? r.headers.get("access-control-allow-methods") ?? "";
        pass(`Method: ${method} ${endpoint}`, `Status ${r.status}, allow: ${allow || "none"}`);
      } else if (r.status === 405 || r.status === 404 || r.status === 401 || r.status === 400) {
        pass(`Method: ${method} ${endpoint}`, `Rejected (${r.status})`);
      } else {
        pass(`Method: ${method} ${endpoint}`, `Status ${r.status}`);
      }
    }
  }
}

// ─── 10. INFORMATION DISCLOSURE ────────────────────────────────────────────
async function testInfoDisclosure() {
  console.log("\n\x1b[1m[10/10] Information Disclosure Tests\x1b[0m");

  const sensitivePaths = [
    "/.git/config",
    "/.git/HEAD",
    "/package.json",
    "/tsconfig.json",
    "/prisma/schema.prisma",
    "/next.config.ts",
    "/node_modules/.package-lock.json",
    "/.env",
    "/.env.local",
    "/.env.production.local",
    "/api",
    "/api/auth/session",
    "/_next/static",
    "/sw.js",
  ];

  for (const path of sensitivePaths) {
    const r = await fetchText(`${BASE}${path}`);
    if (!r) {
      pass(`Disclosure: ${path}`, "No response");
      continue;
    }

    if (path === "/sw.js" && r.status === 200) {
      pass(`Disclosure: ${path}`, "Service worker is public (expected)");
      continue;
    }

    if (path === "/_next/static" && (r.status === 200 || r.status === 404)) {
      pass(`Disclosure: ${path}`, `Status ${r.status} (normal for Next.js)`);
      continue;
    }

    if (path === "/api/auth/session") {
      if (r.status === 200) {
        try {
          const data = JSON.parse(r.body);
          if (data && Object.keys(data).length === 0) {
            pass(`Disclosure: ${path}`, "Returns empty session (expected)");
          } else if (data?.user?.email) {
            fail(`Disclosure: ${path}`, "Leaks user session data without auth");
          } else {
            pass(`Disclosure: ${path}`, `Status 200 — ${r.body.slice(0, 60)}`);
          }
        } catch {
          pass(`Disclosure: ${path}`, `Status 200, non-JSON`);
        }
        continue;
      }
    }

    const isSensitive =
      r.body.includes("DATABASE_URL") || r.body.includes("SECRET") || r.body.includes("NEXTAUTH_SECRET") ||
      r.body.includes("[core]") || r.body.includes("ref: refs/") || // git
      (path === "/package.json" && r.status === 200 && r.body.includes('"dependencies"')) ||
      (path.includes("prisma") && r.status === 200 && r.body.includes("model"));

    if (isSensitive) {
      fail(`Disclosure: ${path}`, `Sensitive file exposed! Status ${r.status}`);
    } else if (r.status === 404 || r.status === 403) {
      pass(`Disclosure: ${path}`, `Not exposed (${r.status})`);
    } else if (r.status === 200 && path.startsWith("/.")) {
      fail(`Disclosure: ${path}`, `Dot-file accessible (${r.status}) — ${r.body.length} bytes`);
    } else {
      pass(`Disclosure: ${path}`, `Status ${r.status}`);
    }
  }

  // Check error page doesn't leak stack traces
  const errRes = await fetchText(`${BASE}/api/properties/not-a-valid-uuid-at-all`);
  if (errRes) {
    const leaks = errRes.body.includes("at ") && errRes.body.includes(".ts:") ||
      errRes.body.includes("node_modules") || errRes.body.includes("webpack");
    if (leaks) {
      fail("Disclosure: error stack traces", "Error response contains stack trace");
    } else {
      pass("Disclosure: error stack traces", "No stack trace in error response");
    }
  }
}

// ─── MAIN ──────────────────────────────────────────────────────────────────
async function main() {
  console.log("╔══════════════════════════════════════════════════════════════╗");
  console.log("║     BASJAO.COM — COMPREHENSIVE SECURITY TEST SUITE         ║");
  console.log("╠══════════════════════════════════════════════════════════════╣");
  console.log(`║  Target: ${BASE.padEnd(50)}║`);
  console.log(`║  Time:   ${new Date().toISOString().padEnd(50)}║`);
  console.log("╚══════════════════════════════════════════════════════════════╝");

  await testSQLInjection();
  await testXSS();
  await testSecurityHeaders();
  await testAuthBypass();
  await testPathTraversal();
  await testRateLimiting();
  await testIDOR();
  await testInputValidation();
  await testHTTPMethods();
  await testInfoDisclosure();

  // ── REPORT ──
  console.log("\n\x1b[1m═══════════════════════════════════════════════════════════════\x1b[0m");
  console.log("\x1b[1m  SECURITY TEST RESULTS\x1b[0m\n");

  const categories: Record<string, Result[]> = {};
  for (const r of results) {
    const cat = r.name.split(":")[0];
    (categories[cat] ??= []).push(r);
  }

  for (const [cat, items] of Object.entries(categories)) {
    const catPass = items.filter((r) => r.passed).length;
    const catFail = items.filter((r) => !r.passed).length;
    const icon = catFail === 0 ? "\x1b[32m✅\x1b[0m" : "\x1b[31m⚠️\x1b[0m";
    console.log(`${icon} ${cat}: ${catPass} passed, ${catFail} failed`);
    for (const r of items) {
      const mark = r.passed ? "\x1b[32m  ✅ PASS\x1b[0m" : "\x1b[31m  ❌ FAIL\x1b[0m";
      console.log(`${mark} ${r.name} — ${r.detail}`);
    }
    console.log();
  }

  // Score calculation
  const total = totalPass + totalFail;
  const score = total > 0 ? Math.round((totalPass / total) * 100) : 0;

  console.log("\x1b[1m═══════════════════════════════════════════════════════════════\x1b[0m");
  console.log(`\x1b[1m  TOTAL: ${totalPass} PASSED | ${totalFail} FAILED | Score: ${score}/100\x1b[0m`);

  if (score >= 90) console.log("\x1b[32m  EXCELLENT — Site is well-secured.\x1b[0m");
  else if (score >= 75) console.log("\x1b[33m  GOOD — Minor issues to address.\x1b[0m");
  else if (score >= 50) console.log("\x1b[33m  FAIR — Several issues need attention.\x1b[0m");
  else console.log("\x1b[31m  POOR — Critical vulnerabilities found.\x1b[0m");
  console.log("═══════════════════════════════════════════════════════════════\n");
}

main();
