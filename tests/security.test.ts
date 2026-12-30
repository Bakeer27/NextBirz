import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  defineConfig,
  isSafeProjectName,
  isSafeRelativeDirectory,
  validateConfig,
} from "@nextbirz/config";
import {
  assertPathWithinRoot,
  assertSafeArchitectureName,
  validateCustomArchitectureJson,
} from "@nextbirz/architecture";
import { VirtualFileSystem, planProjectGeneration } from "@nextbirz/core";
import {
  assertSafeGeneratorName,
  assertSafeRoutePath,
  planCodeGeneration,
} from "@nextbirz/generators";
import { buildInstallInvocation } from "../packages/cli/src/wizard.js";

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "nextbirz-security-test-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe("CLI security hardening", () => {
  it("validates project names and blocks path traversal", () => {
    expect(isSafeProjectName("my-app")).toBe(true);
    expect(isSafeProjectName("@acme/web-app")).toBe(true);

    const malicious = [
      "../escape",
      "../../etc/passwd",
      "foo/bar",
      "foo\\bar",
      "C:\\Windows\\System32",
      "/abs/path",
      "bad\0name",
      "",
    ];
    for (const bad of malicious) {
      expect(isSafeProjectName(bad), `Expected "${bad}" to be rejected`).toBe(false);
      expect(validateConfig({ project: { name: bad } }).valid).toBe(false);
    }
  });

  it("validates module, file, and route names and blocks path traversal", () => {
    expect(assertSafeGeneratorName("UserCard")).toBe("UserCard");
    expect(assertSafeRoutePath("dashboard/settings")).toBe("dashboard/settings");
    expect(assertSafeRoutePath("(auth)/login")).toBe("(auth)/login");
    expect(assertSafeRoutePath("users/[id]")).toBe("users/[id]");

    const cfg = defineConfig({ name: "secure-app" });

    for (const bad of ["../secret", "..\\secret", "/etc/passwd", "a/b", "bad\0name"]) {
      expect(() => assertSafeGeneratorName(bad)).toThrow();
      expect(() => planCodeGeneration(cfg, "module", bad)).toThrow();
      expect(() => planCodeGeneration(cfg, "component", "Card", { feature: bad })).toThrow();
    }

    for (const badRoute of ["../admin", "users/../../etc", "/leading", "win\\slash", "bad\0route"]) {
      expect(() => assertSafeRoutePath(badRoute)).toThrow();
      expect(() => planCodeGeneration(cfg, "api", badRoute)).toThrow();
      expect(() => planCodeGeneration(cfg, "page", badRoute)).toThrow();
    }
  });

  it("blocks path traversal in VirtualFileSystem and refuses silent overwrites", () => {
    const vfs = new VirtualFileSystem();
    expect(() => vfs.addFile("../escape.txt", "nope")).toThrow();
    expect(() => vfs.addFile("src/../../escape.txt", "nope")).toThrow();
    expect(() => vfs.addFile("C:\\evil.txt", "nope")).toThrow();
    expect(() => vfs.addFile("bad\0file.ts", "nope")).toThrow();

    const dir = makeTempDir();
    const existing = path.join(dir, "keep.txt");
    fs.writeFileSync(existing, "original content", "utf-8");

    vfs.addFile("keep.txt", "overwritten content");
    const res = vfs.flushToDisk(dir, { overwrite: false });
    expect(res.conflicts).toContain("keep.txt");
    expect(res.skipped).toContain("keep.txt");
    expect(fs.readFileSync(existing, "utf-8")).toBe("original content");
  });

  it("restricts shell invocations to allowlisted package managers with array arguments", () => {
    expect(buildInstallInvocation("pnpm")).toEqual({ command: "pnpm", args: ["install"] });
    expect(buildInstallInvocation("npm")).toEqual({ command: "npm", args: ["install"] });

    expect(() => buildInstallInvocation("pnpm && whoami")).toThrow();
    expect(() => buildInstallInvocation("cmd.exe")).toThrow();
    expect(() => buildInstallInvocation("sh -c id")).toThrow();
  });

  it("validates custom architecture JSON and rejects paths outside the project root", () => {
    const projectRoot = makeTempDir();

    const valid = validateCustomArchitectureJson(
      {
        name: "org-layout",
        preset: "custom",
        directories: {
          app: "app",
          features: "domains/features",
          components: "ui/components",
        },
        namingConvention: "kebab-case",
        barrelExports: true,
        moduleBoundaries: true,
      },
      projectRoot,
    );
    expect(valid.name).toBe("org-layout");
    expect(valid.directories.features).toBe("domains/features");

    // Reject path traversal in directory overrides
    expect(() =>
      validateCustomArchitectureJson(
        {
          name: "evil-layout",
          preset: "custom",
          directories: { features: "../../outside" },
        },
        projectRoot,
      ),
    ).toThrow();

    // Reject absolute path outside project
    expect(() =>
      validateCustomArchitectureJson(
        {
          name: "abs-layout",
          preset: "custom",
          directories: { components: "/etc/components" },
        },
        projectRoot,
      ),
    ).toThrow();

    // Reject unknown keys and bad architecture names
    expect(() =>
      validateCustomArchitectureJson(
        {
          name: "bad-keys",
          preset: "custom",
          directories: { unknownDir: "foo" },
        },
        projectRoot,
      ),
    ).toThrow();
    expect(() => assertSafeArchitectureName("../escape")).toThrow();
    expect(() => assertPathWithinRoot(projectRoot, "../../outside.json")).toThrow();
    expect(isSafeRelativeDirectory("src/features")).toBe(true);
    expect(isSafeRelativeDirectory("../outside")).toBe(false);
  });
});

describe("Generated app security hardening", () => {
  it("generates CSP + security headers, .env gitignore, env validation, auth guards, and rate limiting", () => {
    const cfg = defineConfig({
      name: "hardened-app",
      database: { provider: "sqlite", orm: "drizzle" },
      authentication: { provider: "better-auth" },
      api: { paradigms: ["route-handlers", "server-actions"] },
      devtools: { securityHeaders: true, envValidation: true },
    });

    const files = planProjectGeneration(cfg).vfs.toRecord();

    // Security headers including CSP
    expect(files["next.config.ts"]).toContain("Content-Security-Policy");
    expect(files["next.config.ts"]).toContain("Strict-Transport-Security");
    expect(files["next.config.ts"]).toContain("X-Frame-Options");

    // .env files ignored while keeping .env.example
    expect(files[".gitignore"]).toContain(".env.*");
    expect(files[".gitignore"]).toContain("!.env.example");

    // Env validation with production guard
    expect(files["src/config/env.ts"]).toContain("assertServerEnv");

    // Rate limiting on auth endpoint
    expect(files["src/lib/auth/rate-limit.ts"]).toContain("checkRateLimit");
    expect(files["src/app/api/auth/[...all]/route.ts"]).toContain("checkRateLimit");
    expect(files["src/app/api/auth/[...all]/route.ts"]).toContain("status: 429");

    // Server-side auth guard inside server actions (not only in proxy.ts)
    expect(files["src/lib/auth/guard.ts"]).toContain("export async function requireAuth");
    expect(files["src/lib/auth/guard.ts"]).toContain("export function requireRole");
    expect(files["src/actions/health.action.ts"]).toContain("requireAuth()");

    // Generated API route handler enforces both requireAuth() and input validation
    const apiFiles = planCodeGeneration(cfg, "api", "projects").toRecord();
    const route = apiFiles["src/app/api/projects/route.ts"]!;
    expect(route).toContain("requireAuth()");
    expect(route).toContain("safeParse");
    expect(route).toContain("Invalid JSON request body");

    // Generated module server actions enforce requireAuth() and input validation
    const modFiles = planCodeGeneration(cfg, "module", "projects").toRecord();
    const action = modFiles["src/features/projects/actions/projects.actions.ts"]!;
    expect(action).toContain("requireAuth()");
    expect(action).toContain("safeParse");
  });
});
