import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: [],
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
