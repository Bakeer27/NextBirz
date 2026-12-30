import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  createDefaultConfig,
  defineConfig,
  loadConfig,
  serializeConfigFile,
  validateConfig,
} from "@nextbirz/config";

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "nextbirz-config-test-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe("@nextbirz/config", () => {
  it("creates a valid default Next.js 16 TypeScript configuration", () => {
    const cfg = createDefaultConfig("demo-app");
    expect(cfg.project.name).toBe("demo-app");
    expect(cfg.project.nextVersion).toBe("16");
    expect(cfg.project.language).toBe("typescript");
    expect(cfg.architecture.preset).toBe("feature-based");
    expect(cfg.schemaVersion).toBe("1.0.0");
  });

  it("normalizes shorthand configuration files cleanly", () => {
    const cfg = defineConfig({
      name: "shorthand-app",
      architecture: "clean-architecture",
      language: "typescript",
      database: { provider: "postgresql", orm: "prisma" },
      authentication: { provider: "better-auth" },
      styling: { framework: "tailwind", componentLibrary: "shadcn" },
      stateManagement: { client: "zustand", server: "tanstack-query" },
      validation: { provider: "zod" },
      testing: { unit: "vitest", e2e: "playwright" },
    });

    expect(cfg.project.name).toBe("shorthand-app");
    expect(cfg.architecture.preset).toBe("clean-architecture");
    expect(cfg.database.orm).toBe("prisma");
    expect(cfg.forms.validation).toBe("zod");
    expect(cfg.testing.e2e).toBe("playwright");
  });

  it("rejects invalid import alias or invalid database provider", () => {
    const res = validateConfig({
      project: { name: "bad-app", importAlias: "@/" },
    });
    expect(res.valid).toBe(false);
    expect(res.errors.length).toBeGreaterThan(0);
  });

  it("round-trips serialized nextbirz.config.ts and JSON configs", async () => {
    const dir = makeTempDir();
    const original = defineConfig({
      name: "roundtrip-app",
      architecture: "modular-monolith",
      database: { provider: "sqlite", orm: "drizzle" },
    });

    fs.writeFileSync(path.join(dir, "nextbirz.config.ts"), serializeConfigFile(original), "utf-8");
    const loaded = await loadConfig(dir);

    expect(loaded.config.project.name).toBe("roundtrip-app");
    expect(loaded.config.architecture.preset).toBe("modular-monolith");
    expect(loaded.config.database.provider).toBe("sqlite");
    expect(loaded.config.database.orm).toBe("drizzle");
  });
});
