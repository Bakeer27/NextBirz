import fs from "node:fs";
import path from "node:path";
import { findConfigFile, loadConfig, type NextBirzConfig } from "@nextbirz/config";
import { validateCompatibility } from "@nextbirz/compatibility";
import { resolveArchitecturePaths } from "@nextbirz/architecture";

export interface DoctorCheck {
  name: string;
  status: "pass" | "warn" | "fail";
  message: string;
}

export interface DoctorReport {
  healthy: boolean;
  configPath: string | null;
  config?: NextBirzConfig;
  checks: DoctorCheck[];
}

export async function runProjectDoctor(cwd: string): Promise<DoctorReport> {
  const checks: DoctorCheck[] = [];
  const configPath = findConfigFile(cwd);

  if (!configPath) {
    checks.push({
      name: "Configuration File",
      status: "fail",
      message: "No nextbirz.config.{ts,mjs,js,json} found in project root.",
    });
    return { healthy: false, configPath: null, checks };
  }

  let config: NextBirzConfig;
  try {
    const loaded = await loadConfig(cwd, configPath);
    config = loaded.config;
    checks.push({
      name: "Configuration Schema",
      status: "pass",
      message: `Loaded ${path.basename(configPath)} (schema v${config.schemaVersion}).`,
    });
  } catch (err) {
    checks.push({
      name: "Configuration Schema",
      status: "fail",
      message: err instanceof Error ? err.message : String(err),
    });
    return { healthy: false, configPath, checks };
  }

  // Compatibility validation
  const compat = validateCompatibility(config);
  if (!compat.valid) {
    for (const issue of compat.errors) {
      checks.push({
        name: `Compatibility (${issue.code})`,
        status: "fail",
        message: issue.message,
      });
    }
  } else {
    checks.push({
      name: "Technology Compatibility",
      status: "pass",
      message: `All ${compat.resolvedIntegrations.length} selected integrations are compatible.`,
    });
  }

  for (const warn of compat.warnings) {
    checks.push({
      name: `Compatibility Warning (${warn.code})`,
      status: "warn",
      message: warn.message,
    });
  }

  // package.json verification
  const pkgPath = path.join(cwd, "package.json");
  if (!fs.existsSync(pkgPath)) {
    checks.push({
      name: "package.json",
      status: "fail",
      message: "Missing package.json in project root.",
    });
  } else {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf-8")) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const allDeps = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };
    if (!allDeps.next) {
      checks.push({
        name: "Next.js Dependency",
        status: "fail",
        message: `"next" is missing from package.json dependencies.`,
      });
    } else {
      checks.push({
        name: "Next.js Dependency",
        status: "pass",
        message: `Found next@${allDeps.next} (target v${config.project.nextVersion}).`,
      });
    }
  }

  // Architecture paths & Next.js 16 proxy check
  const resolved = resolveArchitecturePaths(config);
  const appDirPath = path.join(cwd, resolved.dirs.app);
  if (fs.existsSync(appDirPath)) {
    checks.push({
      name: "App Router Directory",
      status: "pass",
      message: `Found App Router directory at ${resolved.dirs.app}.`,
    });
  } else {
    checks.push({
      name: "App Router Directory",
      status: "fail",
      message: `Expected App Router directory at ${resolved.dirs.app}, but it does not exist.`,
    });
  }

  if (config.project.nextVersion === "16") {
    const legacyMiddleware = path.join(cwd, resolved.srcRoot, `middleware.${resolved.ext}`);
    if (fs.existsSync(legacyMiddleware)) {
      checks.push({
        name: "Next.js 16 Proxy Convention",
        status: "warn",
        message: `Detected deprecated middleware.${resolved.ext} in a Next.js 16 project. Migrate to ${resolved.proxyFile}.`,
      });
    }
  }

  // Environment template check
  const envExamplePath = path.join(cwd, ".env.example");
  if (fs.existsSync(envExamplePath)) {
    checks.push({
      name: "Environment Template",
      status: "pass",
      message: ".env.example is present.",
    });
  } else {
    checks.push({
      name: "Environment Template",
      status: "warn",
      message: ".env.example is missing.",
    });
  }

  const healthy = !checks.some((c) => c.status === "fail");
  return { healthy, configPath, config, checks };
}
