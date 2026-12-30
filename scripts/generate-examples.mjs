import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "../packages/config/dist/index.js";
import { generateProject } from "../packages/core/dist/index.js";
import { runGenerator } from "../packages/generators/dist/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const examplesDir = path.join(rootDir, "examples");

const examples = [
  {
    dir: "basic-nextjs",
    config: defineConfig({
      name: "basic-nextjs-example",
      description: "Minimal Standard Next.js 16 example generated with NextBirz",
      architecture: "standard",
      styling: { framework: "tailwind", componentLibrary: "none" },
      testing: { unit: "vitest", e2e: "none", reactTestingLibrary: true },
    }),
    modules: [],
  },
  {
    dir: "feature-based",
    config: defineConfig({
      name: "feature-based-example",
      description: "Feature-Based Next.js 16 + Prisma 7 + Better Auth + shadcn/ui + Zustand + TanStack Query",
      architecture: "feature-based",
      database: { provider: "postgresql", orm: "prisma" },
      authentication: { provider: "better-auth" },
      styling: { framework: "tailwind", componentLibrary: "shadcn" },
      stateManagement: { client: "zustand", server: "tanstack-query" },
      forms: { library: "react-hook-form", validation: "zod" },
      api: { paradigms: ["route-handlers", "server-actions"], client: "fetch" },
      testing: { unit: "vitest", e2e: "playwright", reactTestingLibrary: true },
      devtools: { docker: true, githubActions: true, envValidation: true, securityHeaders: true },
    }),
    modules: ["users"],
  },
  {
    dir: "clean-architecture",
    config: defineConfig({
      name: "clean-architecture-example",
      description: "Clean Architecture Next.js 16 + SQLite + Drizzle ORM + Auth.js + CSS Modules",
      architecture: "clean-architecture",
      database: { provider: "sqlite", orm: "drizzle" },
      authentication: { provider: "authjs" },
      styling: { framework: "css-modules", componentLibrary: "radix" },
      stateManagement: { client: "redux-toolkit", server: "none" },
      forms: { library: "native", validation: "zod" },
      api: { paradigms: ["route-handlers"], client: "fetch" },
      testing: { unit: "vitest", e2e: "none", reactTestingLibrary: true },
    }),
    modules: ["projects"],
  },
  {
    dir: "modular-monolith",
    config: defineConfig({
      name: "modular-monolith-example",
      description: "Modular Monolith Next.js 16 + MongoDB + Mongoose + Clerk + tRPC + Pino",
      architecture: "modular-monolith",
      database: { provider: "mongodb", orm: "mongoose" },
      authentication: { provider: "clerk" },
      styling: { framework: "tailwind", componentLibrary: "none" },
      stateManagement: { client: "jotai", server: "tanstack-query" },
      forms: { library: "tanstack-form", validation: "zod" },
      api: { paradigms: ["route-handlers", "trpc"], client: "axios" },
      logging: { logger: "pino", monitoring: ["opentelemetry"] },
      testing: { unit: "vitest", e2e: "none", reactTestingLibrary: true },
    }),
    modules: ["billing"],
  },
];

for (const example of examples) {
  const target = path.join(examplesDir, example.dir);
  const res = generateProject(example.config, target, { overwrite: true });
  for (const mod of example.modules) {
    runGenerator(example.config, target, "module", mod, { overwrite: true });
  }
  console.log(`Generated example/${example.dir} (${res.flush.written.length} base files)`);
}
