import { describe, expect, it } from "vitest";
import { defineConfig } from "@nextbirz/config";
import {
  getCompatibleComponentLibraries,
  getCompatibleOrms,
  validateCompatibility,
} from "@nextbirz/compatibility";

describe("@nextbirz/compatibility", () => {
  it("approves supported ORM + database pairs", () => {
    const cases = [
      { provider: "postgresql" as const, orm: "prisma" as const },
      { provider: "mysql" as const, orm: "prisma" as const },
      { provider: "sqlite" as const, orm: "drizzle" as const },
      { provider: "postgresql" as const, orm: "drizzle" as const },
      { provider: "mongodb" as const, orm: "mongoose" as const },
      { provider: "mssql" as const, orm: "prisma" as const },
    ];

    for (const db of cases) {
      const report = validateCompatibility(defineConfig({ name: "app", database: db }));
      expect(report.valid, `Expected ${db.orm}+${db.provider} to be valid`).toBe(true);
    }
  });

  it("blocks incompatible ORM + database combinations", () => {
    const mongoosePg = validateCompatibility(
      defineConfig({ name: "app", database: { provider: "postgresql", orm: "mongoose" } }),
    );
    expect(mongoosePg.valid).toBe(false);
    expect(mongoosePg.errors.some((e) => e.code === "INCOMPATIBLE_ORM_DATABASE")).toBe(true);

    const drizzleMongo = validateCompatibility(
      defineConfig({ name: "app", database: { provider: "mongodb", orm: "drizzle" } }),
    );
    expect(drizzleMongo.valid).toBe(false);

    const ormNoDb = validateCompatibility(
      defineConfig({ name: "app", database: { provider: "none", orm: "prisma" } }),
    );
    expect(ormNoDb.valid).toBe(false);
    expect(ormNoDb.errors.some((e) => e.code === "ORM_WITHOUT_DATABASE")).toBe(true);
  });

  it("enforces styling and UI library compatibility", () => {
    const shadcnNoTailwind = validateCompatibility(
      defineConfig({
        name: "app",
        styling: { framework: "css-modules", componentLibrary: "shadcn" },
      }),
    );
    expect(shadcnNoTailwind.valid).toBe(false);
    expect(shadcnNoTailwind.errors.some((e) => e.code === "SHADCN_REQUIRES_TAILWIND")).toBe(true);

    const cssModulesRadix = validateCompatibility(
      defineConfig({
        name: "app",
        styling: { framework: "css-modules", componentLibrary: "radix" },
      }),
    );
    expect(cssModulesRadix.valid).toBe(true);
    expect(getCompatibleComponentLibraries("css-modules")).not.toContain("shadcn");
    expect(getCompatibleComponentLibraries("tailwind")).toContain("shadcn");
  });

  it("validates Better Auth database requirement and tRPC TypeScript requirement", () => {
    const baNoDb = validateCompatibility(
      defineConfig({
        name: "app",
        database: { provider: "none", orm: "none" },
        authentication: { provider: "better-auth" },
      }),
    );
    expect(baNoDb.valid).toBe(false);
    expect(baNoDb.errors.some((e) => e.code === "BETTER_AUTH_REQUIRES_DATABASE")).toBe(true);

    const trpcJs = validateCompatibility(
      defineConfig({
        name: "app",
        language: "javascript",
        api: { paradigms: ["trpc"] },
      }),
    );
    expect(trpcJs.valid).toBe(false);
    expect(trpcJs.errors.some((e) => e.code === "TRPC_REQUIRES_TYPESCRIPT")).toBe(true);
  });

  it("returns accurate compatible ORM lists per database", () => {
    expect(getCompatibleOrms("mongodb")).toContain("mongoose");
    expect(getCompatibleOrms("mongodb")).not.toContain("drizzle");
    expect(getCompatibleOrms("postgresql")).toContain("prisma");
    expect(getCompatibleOrms("postgresql")).toContain("drizzle");
    expect(getCompatibleOrms("postgresql")).not.toContain("mongoose");
    expect(getCompatibleOrms("none")).toEqual(["none"]);
  });
});
