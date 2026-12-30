import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    include: ["packages/**/*.test.ts", "tests/**/*.test.ts"],
    testTimeout: 30000,
  },
  resolve: {
    alias: {
      "@nextbirz/config": path.resolve(__dirname, "packages/config/src/index.ts"),
      "@nextbirz/compatibility": path.resolve(__dirname, "packages/compatibility/src/index.ts"),
      "@nextbirz/architecture": path.resolve(__dirname, "packages/architecture/src/index.ts"),
      "@nextbirz/templates": path.resolve(__dirname, "packages/templates/src/index.ts"),
      "@nextbirz/integrations": path.resolve(__dirname, "packages/integrations/src/index.ts"),
      "@nextbirz/core": path.resolve(__dirname, "packages/core/src/index.ts"),
      "@nextbirz/generators": path.resolve(__dirname, "packages/generators/src/index.ts"),
    },
  },
});
