import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./", import.meta.url)),
    },
  },

  test: {
    environment: "node",
    pool: "threads",
    maxWorkers: 2,
    include: ["tests/**/*.test.ts"],
    clearMocks: true,
  },
});
