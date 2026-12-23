/**
 * 50K traffic load test — wave-based simulation against production.
 *
 * Usage:  npx tsx tests/load-test-50k.ts
 */

const BASE_URL = "https://basjao.com";

const ENDPOINTS = [
  { path: "/", weight: 25 },
  { path: "/explore", weight: 20 },
  { path: "/api/properties", weight: 20 },
  { path: "/api/properties?city=Karachi", weight: 15 },
  { path: "/api/properties?city=Lahore", weight: 10 },
  { path: "/api/properties?city=Islamabad", weight: 10 },
];

const WAVES = [
  { name: "Warmup", requests: 1_000, concurrency: 20 },
  { name: "Ramp Up", requests: 9_000, concurrency: 50 },
  { name: "Peak", requests: 30_000, concurrency: 100 },
  { name: "Sustained", requests: 10_000, concurrency: 75 },
];

interface Result {
  endpoint: string;
  status: number;
  ms: number;
  ok: boolean;
  bytes: number;
}

function pickEndpoint(): string {
  const total = ENDPOINTS.reduce((s, e) => s + e.weight, 0);
  let r = Math.random() * total;
  for (const e of ENDPOINTS) {
    r -= e.weight;
    if (r <= 0) return e.path;
  }
  return ENDPOINTS[0].path;
}

async function hit(endpoint: string): Promise<Result> {
  const start = performance.now();
  try {
    const res = await fetch(`${BASE_URL}${endpoint}`, {
      headers: { "User-Agent": "basjao-loadtest/2.0" },
      signal: AbortSignal.timeout(20_000),
    });
    const buf = await res.arrayBuffer();
    return { endpoint, status: res.status, ms: performance.now() - start, ok: res.ok, bytes: buf.byteLength };
  } catch {
    return { endpoint, status: 0, ms: performance.now() - start, ok: false, bytes: 0 };
  }
}

async function runWave(name: string, total: number, concurrency: number): Promise<Result[]> {
  const results: Result[] = [];
  let launched = 0;
  let running = 0;
  const startTime = performance.now();

  return new Promise((resolve) => {
    function next() {
      while (running < concurrency && launched < total) {
        running++;
        launched++;
        const ep = pickEndpoint();
        hit(ep).then((r) => {
          results.push(r);
          running--;
          if (results.length % 2500 === 0) {
            const elapsed = ((performance.now() - startTime) / 1000).toFixed(1);
            const rps = Math.round(results.length / ((performance.now() - startTime) / 1000));
            console.log(`  [${name}] ${results.length}/${total} done  (${elapsed}s, ~${rps} req/s)`);
          }
          if (results.length === total) {
            resolve(results);
          } else {
            next();
          }
        });
      }
    }
    next();
  });
}

function percentile(sorted: number[], p: number): number {
  const i = Math.floor(sorted.length * p);
  return Math.round(sorted[Math.min(i, sorted.length - 1)]);
}

function printWaveStats(name: string, results: Result[], durationSec: number) {
  const times = results.map((r) => r.ms).sort((a, b) => a - b);
  const success = results.filter((r) => r.ok).length;
  const fail = results.length - success;
  const totalBytes = results.reduce((s, r) => s + r.bytes, 0);

  const statusCodes: Record<number, number> = {};
  for (const r of results) statusCodes[r.status] = (statusCodes[r.status] ?? 0) + 1;

  const byEndpoint: Record<string, { count: number; ok: number; avgMs: number }> = {};
  for (const ep of ENDPOINTS) {
    const epResults = results.filter((r) => r.endpoint === ep.path);
    byEndpoint[ep.path] = {
      count: epResults.length,
      ok: epResults.filter((r) => r.ok).length,
      avgMs: epResults.length ? Math.round(epResults.reduce((s, r) => s + r.ms, 0) / epResults.length) : 0,
    };
  }

  console.log(`\n${"═".repeat(65)}`);
  console.log(`  WAVE: ${name}  (${results.length} requests, ${durationSec.toFixed(1)}s)`);
  console.log(`${"═".repeat(65)}`);
  console.log(`  Success:    ${success}/${results.length}  (${((success / results.length) * 100).toFixed(1)}%)`);
  console.log(`  Failures:   ${fail}`);
  console.log(`  Throughput: ${Math.round(results.length / durationSec)} req/s`);
  console.log(`  Data:       ${(totalBytes / (1024 * 1024)).toFixed(1)} MB`);
  console.log(`  ─── Latency ───`);
  console.log(`  Avg:  ${Math.round(times.reduce((s, t) => s + t, 0) / times.length)} ms`);
  console.log(`  P50:  ${percentile(times, 0.5)} ms`);
  console.log(`  P95:  ${percentile(times, 0.95)} ms`);
  console.log(`  P99:  ${percentile(times, 0.99)} ms`);
  console.log(`  Max:  ${Math.round(times[times.length - 1])} ms`);
  console.log(`  ─── Status Codes ───`);
  for (const [code, count] of Object.entries(statusCodes).sort()) {
    console.log(`  ${code === "0" ? "TIMEOUT/ERR" : code}: ${count}`);
  }
  console.log(`  ─── Per Endpoint ───`);
  for (const [ep, s] of Object.entries(byEndpoint)) {
    console.log(`  ${ep.padEnd(40)} ${s.count} reqs, ${s.ok} ok, avg ${s.avgMs}ms`);
  }
}

async function main() {
  const totalRequests = WAVES.reduce((s, w) => s + w.requests, 0);
  console.log(`\nBasjao 50K Load Test`);
  console.log(`Target:          ${BASE_URL}`);
  console.log(`Total requests:  ${totalRequests.toLocaleString()}`);
  console.log(`Waves:           ${WAVES.map((w) => `${w.name}(${w.requests.toLocaleString()}@${w.concurrency})`).join(" → ")}\n`);

  const allResults: Result[] = [];
  const globalStart = performance.now();

  for (const wave of WAVES) {
    console.log(`\n▶ Starting wave: ${wave.name} — ${wave.requests.toLocaleString()} requests @ ${wave.concurrency} concurrency`);
    const waveStart = performance.now();
    const results = await runWave(wave.name, wave.requests, wave.concurrency);
    const waveDuration = (performance.now() - waveStart) / 1000;
    allResults.push(...results);
    printWaveStats(wave.name, results, waveDuration);

    console.log("\n  Cooling down 3s...");
    await new Promise((r) => setTimeout(r, 3000));
  }

  const globalDuration = (performance.now() - globalStart) / 1000;
  const allTimes = allResults.map((r) => r.ms).sort((a, b) => a - b);
  const totalSuccess = allResults.filter((r) => r.ok).length;
  const totalFail = allResults.length - totalSuccess;
  const totalBytes = allResults.reduce((s, r) => s + r.bytes, 0);

  console.log(`\n${"█".repeat(65)}`);
  console.log(`  FINAL SUMMARY — 50K LOAD TEST`);
  console.log(`${"█".repeat(65)}`);
  console.log(`  Target:          ${BASE_URL}`);
  console.log(`  Total duration:  ${globalDuration.toFixed(1)}s`);
  console.log(`  Total requests:  ${allResults.length.toLocaleString()}`);
  console.log(`  Success rate:    ${totalSuccess.toLocaleString()}/${allResults.length.toLocaleString()} (${((totalSuccess / allResults.length) * 100).toFixed(2)}%)`);
  console.log(`  Failures:        ${totalFail.toLocaleString()}`);
  console.log(`  Avg throughput:  ${Math.round(allResults.length / globalDuration)} req/s`);
  console.log(`  Total data:      ${(totalBytes / (1024 * 1024)).toFixed(1)} MB`);
  console.log(`  ─── Overall Latency ───`);
  console.log(`  Avg:  ${Math.round(allTimes.reduce((s, t) => s + t, 0) / allTimes.length)} ms`);
  console.log(`  P50:  ${percentile(allTimes, 0.5)} ms`);
  console.log(`  P95:  ${percentile(allTimes, 0.95)} ms`);
  console.log(`  P99:  ${percentile(allTimes, 0.99)} ms`);
  console.log(`  Max:  ${Math.round(allTimes[allTimes.length - 1])} ms`);
  console.log(`${"█".repeat(65)}`);

  if (totalFail / allResults.length > 0.05) {
    console.log("\n  ⚠ WARNING: Over 5% of requests failed. Site may struggle under heavy load.");
  } else if (percentile(allTimes, 0.95) > 3000) {
    console.log("\n  ⚠ WARNING: P95 latency over 3s. Performance tuning recommended.");
  } else {
    console.log("\n  ✓ Site handled 50K requests well.");
  }
}

main().catch(console.error);
