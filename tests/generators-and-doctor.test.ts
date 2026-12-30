import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { defineConfig } from "@nextbirz/config";
import { generateProject, runProjectDoctor } from "@nextbirz/core";
import { runGenerator } from "@nextbirz/generators";

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "nextbirz-codegens-test-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe("@nextbirz/generators & doctor", () => {
  it("generates Prisma-compatible services in Prisma projects and Drizzle-compatible services in Drizzle projects", () => {
    const prismaDir = makeTempDir();
    const prismaCfg = defineConfig({
      name: "prisma-proj",
      architecture: "feature-based",
      database: { provider: "postgresql", orm: "prisma" },
      forms: { validation: "zod" },
    });
    generateProject(prismaCfg, prismaDir);

    const prismaMod = runGenerator(prismaCfg, prismaDir, "module", "users");
    const prismaService = prismaMod.files["src/features/users/services/users.service.ts"]!;
    expect(prismaService).toContain("prisma.user.findMany");
    expect(prismaService).not.toContain("drizzle-orm");
    expect(prismaMod.files["src/features/users/index.ts"]).toContain('export * from "./services/users.service"');

    const drizzleDir = makeTempDir();
    const drizzleCfg = defineConfig({
      name: "drizzle-proj",
      architecture: "modular-monolith",
      database: { provider: "sqlite", orm: "drizzle" },
      forms: { validation: "valibot" },
      stateManagement: { server: "tanstack-query" },
    });
    generateProject(drizzleCfg, drizzleDir);

    const drizzleMod = runGenerator(drizzleCfg, drizzleDir, "module", "orders");
    const drizzleService = drizzleMod.files["src/modules/orders/services/orders.service.ts"]!;
    expect(drizzleService).toContain('from "drizzle-orm"');
    expect(drizzleService).not.toContain("@prisma/client");
    expect(drizzleMod.files["src/modules/orders/schemas/orders.schema.ts"]).toContain('from "valibot"');
    expect(drizzleMod.files["src/modules/orders/hooks/use-orders.ts"]).toContain("useQuery");
  });

  it("generates component, hook, page, api, and test artifacts cleanly", () => {
    const dir = makeTempDir();
    const cfg = defineConfig({
      name: "artifacts-proj",
      architecture: "standard",
      testing: { unit: "vitest" },
    });
    generateProject(cfg, dir);

    const comp = runGenerator(cfg, dir, "component", "UserCard", { client: true });
    expect(comp.files["src/components/shared/user-card.tsx"]).toContain('"use client"');

    const page = runGenerator(cfg, dir, "page", "dashboard");
    expect(page.files["src/app/dashboard/page.tsx"]).toContain("DashboardPage");

    const api = runGenerator(cfg, dir, "api", "users");
    expect(api.files["src/app/api/users/route.ts"]).toContain("export async function GET");

    const test = runGenerator(cfg, dir, "test", "UserService");
    expect(test.files["__tests__/user-service.test.ts"]).toContain('from "vitest"');
  });

  it("passes doctor checks on a freshly generated project and warns on legacy middleware.ts in Next.js 16", async () => {
    const dir = makeTempDir();
    const cfg = defineConfig({ name: "healthy-app", nextVersion: "16" });
    generateProject(cfg, dir);

    const report1 = await runProjectDoctor(dir);
    expect(report1.healthy).toBe(true);

    // Introduce deprecated middleware.ts in a Next.js 16 project
    fs.writeFileSync(path.join(dir, "src/middleware.ts"), "export function middleware() {}\n");
    const report2 = await runProjectDoctor(dir);
    expect(report2.checks.some((c) => c.name === "Next.js 16 Proxy Convention" && c.status === "warn")).toBe(true);
  });
});
