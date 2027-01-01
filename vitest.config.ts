import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Integration tests must run sequentially — database triggers and audit logs
    // require serial execution to avoid race conditions and ensure test isolation.
    environment: "node",
    globals: true,
    pool: "forks",
    poolOptions: {
      forks: {
        singleFork: true, // Enforce single-process serial execution
      },
    },
    // Isolate tests to prevent cross-test pollution
    isolate: true,
    // Stop on first failure for integration tests
    bail: 1,
    // Timeout for database operations
    testTimeout: 30000,
  },
});
