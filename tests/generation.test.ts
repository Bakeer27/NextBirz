import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { defineConfig } from "@nextbirz/config";
import { generateProject, planProjectGeneration } from "@nextbirz/core";

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "nextbirz-gen-test-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe("@nextbirz/core project generation", () => {
  it("generates a Next.js 16 Feature-Based + Prisma 7 + Better Auth + shadcn/ui project", () => {
    const plan = planProjectGeneration(
      defineConfig({
        name: "saas-app",
        nextVersion: "16",
        architecture: "feature-based",
        database: { provider: "postgresql", orm: "prisma" },
        authentication: { provider: "better-auth" },
        styling: { framework: "tailwind", componentLibrary: "shadcn" },
        stateManagement: { client: "zustand", server: "tanstack-query" },
        forms: { library: "react-hook-form", validation: "zod" },
        testing: { unit: "vitest", e2e: "playwright", reactTestingLibrary: true },
        logging: { logger: "pino", monitoring: ["opentelemetry"] },
        devtools: { docker: true, githubActions: true, securityHeaders: true, envValidation: true },
      }),
    );

    const files = plan.vfs.toRecord();

    // Prisma 7 conventions
    expect(files["prisma.config.ts"]).toContain('from "prisma/config"');
    expect(files["prisma/schema.prisma"]).not.toContain("url");
    expect(files["src/lib/db/prisma.ts"]).toContain("PrismaPg");

    // Next.js 16 proxy.ts convention (NOT middleware.ts)
    expect(files["src/proxy.ts"]).toContain("export function proxy");
    expect(files["src/middleware.ts"]).toBeUndefined();

    // Better Auth + Prisma adapter
    expect(files["src/lib/auth/auth.ts"]).toContain("prismaAdapter");
    expect(files["src/app/api/auth/[...all]/route.ts"]).toContain("toNextJsHandler");

    // Tailwind v4 + shadcn/ui
    expect(files["postcss.config.mjs"]).toContain("@tailwindcss/postcss");
    expect(files["src/app/globals.css"]).toContain('@import "tailwindcss";');
    expect(files["components.json"]).toBeDefined();
    expect(files["src/components/ui/button.tsx"]).toBeDefined();

    // Package.json scripts & dependencies
    const pkg = JSON.parse(files["package.json"]!);
    expect(pkg.dependencies.next).toBe("16.5.3");
    expect(pkg.dependencies["@prisma/adapter-pg"]).toBeDefined();
    expect(pkg.dependencies["better-auth"]).toBeDefined();
    expect(pkg.dependencies["zustand"]).toBeDefined();
    expect(pkg.dependencies["@tanstack/react-query"]).toBeDefined();
    expect(pkg.scripts.lint).toBe("eslint .");
    expect(pkg.scripts.test).toBe("vitest run");
    expect(pkg.scripts["test:e2e"]).toBe("playwright test");
  });

  it("generates Next.js 15 middleware.ts convention when nextVersion is 15", () => {
    const plan = planProjectGeneration(
      defineConfig({
        name: "legacy-lts-app",
        nextVersion: "15",
        authentication: { provider: "supabase-auth" },
      }),
    );
    const files = plan.vfs.toRecord();
    expect(files["src/middleware.ts"]).toContain("export async function middleware");
    expect(files["src/proxy.ts"]).toBeUndefined();
  });

  it("generates Clean Architecture + SQLite + Drizzle + tRPC + Auth.js cleanly", () => {
    const plan = planProjectGeneration(
      defineConfig({
        name: "clean-drizzle",
        architecture: "clean-architecture",
        database: { provider: "sqlite", orm: "drizzle" },
        authentication: { provider: "authjs" },
        api: { paradigms: ["route-handlers", "trpc"], client: "axios" },
        testing: { unit: "jest", e2e: "cypress", reactTestingLibrary: true },
      }),
    );

    const files = plan.vfs.toRecord();
    expect(files["drizzle.config.ts"]).toContain('dialect: "sqlite"');
    expect(files["src/infrastructure/database/index.ts"]).toContain("better-sqlite3");
    expect(files["src/infrastructure/database/prisma.ts"]).toBeUndefined();
    expect(files["src/trpc/routers/_app.ts"]).toBeDefined();
    expect(files["src/app/api/trpc/[trpc]/route.ts"]).toContain("fetchRequestHandler");
    expect(files["src/domain/entities/base-entity.ts"]).toBeDefined();
    expect(files["jest.config.mjs"]).toBeDefined();
    expect(files["cypress.config.ts"]).toBeDefined();
  });

  it("supports dry-run mode without writing files and refuses silent overwrites", () => {
    const dir = makeTempDir();
    const cfg = defineConfig({ name: "safe-write-app" });

    // Dry run writes nothing
    const dry = generateProject(cfg, dir, { dryRun: true });
    expect(dry.flush.dryRun).toBe(true);
    expect(dry.flush.written.length).toBeGreaterThan(5);
    expect(fs.existsSync(path.join(dir, "package.json"))).toBe(false);

    // Pre-existing user file should not be silently overwritten
    const readmePath = path.join(dir, "README.md");
    fs.writeFileSync(readmePath, "# Custom User README\n", "utf-8");

    const real = generateProject(cfg, dir, { dryRun: false, overwrite: false });
    expect(real.flush.skipped).toContain("README.md");
    expect(fs.readFileSync(readmePath, "utf-8")).toBe("# Custom User README\n");
    expect(fs.existsSync(path.join(dir, "package.json"))).toBe(true);
  });
});
