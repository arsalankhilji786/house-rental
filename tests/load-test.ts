/**
 * Traffic load test — simulates real user journeys against the production site.
 *
 * Usage:
 *   npx tsx tests/load-test.ts                          # defaults: 50 users, 3 rounds
 *   npx tsx tests/load-test.ts --users 100 --rounds 5   # custom
 *   npx tsx tests/load-test.ts --url http://localhost:3000
 */

const BASE_URL =
  getArg("--url") ?? "https://basjao.com";
const CONCURRENT_USERS = Number(getArg("--users") ?? 50);
const ROUNDS = Number(getArg("--rounds") ?? 3);

// ── helpers ──────────────────────────────────────────────────────────

function getArg(flag: string): string | undefined {
  const i = process.argv.indexOf(flag);
  return i !== -1 ? process.argv[i + 1] : undefined;
}

interface RequestResult {
  route: string;
  status: number;
  durationMs: number;
  ok: boolean;
  bytes: number;
}

async function timedFetch(
  route: string,
  init?: RequestInit,
): Promise<RequestResult> {
  const url = `${BASE_URL}${route}`;
  const start = performance.now();
  try {
    const res = await fetch(url, {
      ...init,
      headers: { "User-Agent": "basjao-load-test/1.0", ...init?.headers },
      signal: AbortSignal.timeout(15_000),
    });
    const body = await res.arrayBuffer();
    return {
      route,
      status: res.status,
      durationMs: Math.round(performance.now() - start),
      ok: res.ok,
      bytes: body.byteLength,
    };
  } catch (err) {
    return {
      route,
      status: 0,
      durationMs: Math.round(performance.now() - start),
      ok: false,
      bytes: 0,
    };
  }
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

// ── user journey scenarios ───────────────────────────────────────────

const CITIES = ["Karachi", "Lahore", "Islamabad", "Rawalpindi", "Faisalabad"];
const PROPERTY_TYPES = ["house", "apartment", "room", "shop"];

async function journeyBrowseAndSearch(): Promise<RequestResult[]> {
  const results: RequestResult[] = [];

  // 1. Visit homepage
  results.push(await timedFetch("/"));
  await sleep(500 + Math.random() * 1000);

  // 2. Go to explore page
  results.push(await timedFetch("/explore"));
  await sleep(300 + Math.random() * 700);

  // 3. Search with filters
  const city = pick(CITIES);
  const type = pick(PROPERTY_TYPES);
  results.push(
    await timedFetch(
      `/api/properties?city=${city}&propertyType=${type}&maxRent=80000`,
    ),
  );
  await sleep(200 + Math.random() * 500);

  // 4. Another search with different filters
  results.push(
    await timedFetch(
      `/api/properties?city=${pick(CITIES)}&minRent=20000&maxRent=60000`,
    ),
  );

  return results;
}

async function journeyViewProperty(): Promise<RequestResult[]> {
  const results: RequestResult[] = [];

  // 1. Search for properties
  const searchRes = await timedFetch(`/api/properties?city=${pick(CITIES)}`);
  results.push(searchRes);
  await sleep(300 + Math.random() * 500);

  // 2. Visit a property detail page (try IDs 1-20)
  const propertyId = Math.floor(Math.random() * 20) + 1;
  results.push(await timedFetch(`/properties/${propertyId}`));
  await sleep(200 + Math.random() * 400);

  // 3. Fetch property API data
  results.push(await timedFetch(`/api/properties/${propertyId}`));

  return results;
}

async function journeyQuickBrowse(): Promise<RequestResult[]> {
  const results: RequestResult[] = [];

  // Fast user: homepage → explore → leave
  results.push(await timedFetch("/"));
  await sleep(200 + Math.random() * 300);
  results.push(await timedFetch("/explore"));
  await sleep(100 + Math.random() * 200);
  results.push(await timedFetch("/login"));

  return results;
}

async function journeyAuthPages(): Promise<RequestResult[]> {
  const results: RequestResult[] = [];

  results.push(await timedFetch("/login"));
  await sleep(300 + Math.random() * 500);
  results.push(await timedFetch("/register"));
  await sleep(200 + Math.random() * 400);
  results.push(await timedFetch("/api/auth/me"));

  return results;
}

const JOURNEYS = [
  { name: "browse-and-search", fn: journeyBrowseAndSearch, weight: 40 },
  { name: "view-property", fn: journeyViewProperty, weight: 30 },
  { name: "quick-browse", fn: journeyQuickBrowse, weight: 20 },
  { name: "auth-pages", fn: journeyAuthPages, weight: 10 },
];

function pickJourney() {
  const total = JOURNEYS.reduce((s, j) => s + j.weight, 0);
  let r = Math.random() * total;
  for (const j of JOURNEYS) {
    r -= j.weight;
    if (r <= 0) return j;
  }
  return JOURNEYS[0];
}

// ── run simulation ───────────────────────────────────────────────────

async function simulateUser(userId: number): Promise<RequestResult[]> {
  const journey = pickJourney();
  try {
    return await journey.fn();
  } catch {
    return [];
  }
}

interface RoundStats {
  round: number;
  totalRequests: number;
  successCount: number;
  failCount: number;
  avgLatencyMs: number;
  p50Ms: number;
  p95Ms: number;
  p99Ms: number;
  maxMs: number;
  totalBytes: number;
  requestsPerSecond: number;
  statusCodes: Record<number, number>;
}

function computeStats(
  round: number,
  results: RequestResult[],
  durationSec: number,
): RoundStats {
  const durations = results.map((r) => r.durationMs).sort((a, b) => a - b);
  const statusCodes: Record<number, number> = {};
  for (const r of results) {
    statusCodes[r.status] = (statusCodes[r.status] ?? 0) + 1;
  }

  return {
    round,
    totalRequests: results.length,
    successCount: results.filter((r) => r.ok).length,
    failCount: results.filter((r) => !r.ok).length,
    avgLatencyMs: Math.round(
      durations.reduce((s, d) => s + d, 0) / durations.length,
    ),
    p50Ms: durations[Math.floor(durations.length * 0.5)] ?? 0,
    p95Ms: durations[Math.floor(durations.length * 0.95)] ?? 0,
    p99Ms: durations[Math.floor(durations.length * 0.99)] ?? 0,
    maxMs: durations[durations.length - 1] ?? 0,
    totalBytes: results.reduce((s, r) => s + r.bytes, 0),
    requestsPerSecond: Math.round(results.length / durationSec),
    statusCodes,
  };
}

function printStats(stats: RoundStats) {
  console.log(`\n${"═".repeat(60)}`);
  console.log(`  ROUND ${stats.round} RESULTS`);
  console.log(`${"═".repeat(60)}`);
  console.log(`  Requests:      ${stats.totalRequests}`);
  console.log(
    `  Success/Fail:  ${stats.successCount} / ${stats.failCount}  (${((stats.successCount / stats.totalRequests) * 100).toFixed(1)}% success)`,
  );
  console.log(`  Throughput:    ${stats.requestsPerSecond} req/s`);
  console.log(
    `  Data:          ${(stats.totalBytes / 1024).toFixed(1)} KB transferred`,
  );
  console.log(`  ─── Latency ───`);
  console.log(`  Average:       ${stats.avgLatencyMs} ms`);
  console.log(`  P50:           ${stats.p50Ms} ms`);
  console.log(`  P95:           ${stats.p95Ms} ms`);
  console.log(`  P99:           ${stats.p99Ms} ms`);
  console.log(`  Max:           ${stats.maxMs} ms`);
  console.log(`  ─── Status Codes ───`);
  for (const [code, count] of Object.entries(stats.statusCodes)) {
    console.log(`  ${code === "0" ? "TIMEOUT" : code}:  ${count}`);
  }
}

function printSummary(allStats: RoundStats[]) {
  const totalReqs = allStats.reduce((s, r) => s + r.totalRequests, 0);
  const totalSuccess = allStats.reduce((s, r) => s + r.successCount, 0);
  const totalFail = allStats.reduce((s, r) => s + r.failCount, 0);
  const avgLatency = Math.round(
    allStats.reduce((s, r) => s + r.avgLatencyMs, 0) / allStats.length,
  );
  const maxP99 = Math.max(...allStats.map((r) => r.p99Ms));

  console.log(`\n${"█".repeat(60)}`);
  console.log(`  FINAL SUMMARY`);
  console.log(`${"█".repeat(60)}`);
  console.log(`  Target:            ${BASE_URL}`);
  console.log(`  Concurrent users:  ${CONCURRENT_USERS}`);
  console.log(`  Rounds:            ${ROUNDS}`);
  console.log(`  Total requests:    ${totalReqs}`);
  console.log(
    `  Overall success:   ${totalSuccess}/${totalReqs} (${((totalSuccess / totalReqs) * 100).toFixed(1)}%)`,
  );
  console.log(`  Overall failures:  ${totalFail}`);
  console.log(`  Avg latency:       ${avgLatency} ms`);
  console.log(`  Worst P99:         ${maxP99} ms`);
  console.log(`${"█".repeat(60)}`);

  if (totalFail / totalReqs > 0.05) {
    console.log(
      "\n  ⚠ WARNING: Over 5% of requests failed. Your site may struggle under this load.",
    );
  } else if (avgLatency > 2000) {
    console.log(
      "\n  ⚠ WARNING: Average latency is over 2s. Performance may need attention.",
    );
  } else {
    console.log(
      "\n  ✓ Site handled the load well.",
    );
  }
}

async function main() {
  console.log(`\nBasjao Load Test`);
  console.log(`Target:      ${BASE_URL}`);
  console.log(`Users:       ${CONCURRENT_USERS}`);
  console.log(`Rounds:      ${ROUNDS}`);
  console.log(`Journeys:    browse-and-search (40%), view-property (30%), quick-browse (20%), auth-pages (10%)\n`);

  // Warm-up request
  console.log("Warming up...");
  await timedFetch("/");

  const allStats: RoundStats[] = [];

  for (let round = 1; round <= ROUNDS; round++) {
    console.log(`\nStarting round ${round}/${ROUNDS} with ${CONCURRENT_USERS} concurrent users...`);

    const roundStart = performance.now();
    const userPromises = Array.from({ length: CONCURRENT_USERS }, (_, i) =>
      simulateUser(i),
    );
    const allResults = (await Promise.all(userPromises)).flat();
    const durationSec = (performance.now() - roundStart) / 1000;

    const stats = computeStats(round, allResults, durationSec);
    allStats.push(stats);
    printStats(stats);

    // Pause between rounds
    if (round < ROUNDS) {
      console.log("\nCooling down 2s before next round...");
      await sleep(2000);
    }
  }

  printSummary(allStats);
}

main().catch(console.error);
