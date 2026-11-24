// Vitest config (ESM). Named `.mjs` so Vite's native config loader treats it
// as ESM instead of warning about ESM-in-CJS (its default loader is planned to
// drop CommonJS-only `.ts` configs in a future major version).
import { fileURLToPath } from "node:url";
import path from "node:path";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: [],
    // Playwright owns tests/golden-path.spec.ts; Vitest only runs unit tests.
    exclude: ["node_modules/**", "dist/**", ".next/**", "tests/e2e/**", "tests/**/*.spec.ts"],
    testTimeout: 30000,
    // The default `forks` pool hangs on Windows worker startup (timeout
    // waiting for fork). `threads` runs the suite reliably on every platform.
    pool: "threads",
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
});