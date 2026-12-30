import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import * as p from "@clack/prompts";
import pc from "picocolors";
import {
  createDefaultConfig,
  isSafeProjectName,
  isSafeRelativeDirectory,
  loadConfig,
  normalizeConfig,
  type ApiClient,
  type ApiParadigm,
  type ArchitecturePreset,
  type AuthProvider,
  type ClientState,
  type ComponentLibrary,
  type DatabaseProvider,
  type E2ETestFramework,
  type FormLibrary,
  type Language,
  type LoggerProvider,
  type MonitoringProvider,
  type NextBirzConfig,
  type NextVersion,
  type OrmProvider,
  type PackageManager,
  type ServerState,
  type StylingFramework,
  type UnitTestFramework,
  type ValidationLibrary,
} from "@nextbirz/config";
import {
  getCompatibleAuthProviders,
  getCompatibleComponentLibraries,
  getCompatibleOrms,
  validateCompatibility,
} from "@nextbirz/compatibility";
import { listArchitecturePresets } from "@nextbirz/architecture";
import { generateProject, planProjectGeneration } from "@nextbirz/core";

const ALLOWED_PACKAGE_MANAGERS: ReadonlySet<PackageManager> = new Set([
  "npm",
  "pnpm",
  "yarn",
  "bun",
]);

/**
 * Builds a safe, allowlisted child-process invocation for dependency installation.
 * Arguments are always passed as an array and the executable is restricted to known package managers.
 */
export function buildInstallInvocation(pm: string): {
  command: PackageManager;
  args: string[];
} {
  if (!ALLOWED_PACKAGE_MANAGERS.has(pm as PackageManager)) {
    throw new Error(
      `Unsupported package manager "${pm}". Allowed: ${[...ALLOWED_PACKAGE_MANAGERS].join(", ")}.`,
    );
  }
  return {
    command: pm as PackageManager,
    args: ["install"],
  };
}

export interface WizardOptions {
  targetDir?: string;
  yes?: boolean;
  dryRun?: boolean;
  skipInstall?: boolean;
  configPath?: string;
  preset?: ArchitecturePreset;
  overwrite?: boolean;
}

function unwrapPrompt<T>(value: T | symbol): T {
  if (p.isCancel(value)) {
    p.cancel("Operation cancelled.");
    process.exit(0);
  }
  return value;
}

export async function runInitWizard(options: WizardOptions = {}): Promise<void> {
  p.intro(pc.bgCyan(pc.black(" NextBirz — Next.js Architecture & Scaffolding Framework ")));

  let config: NextBirzConfig;
  let targetDir = options.targetDir;

  if (options.configPath) {
    const loaded = await loadConfig(process.cwd(), options.configPath);
    config = loaded.config;
    targetDir = targetDir ?? config.project.name;
    p.log.info(`Loaded configuration from ${pc.cyan(loaded.filePath)}`);
  } else if (options.yes) {
    const projectName = targetDir ? path.basename(path.resolve(targetDir)) : "my-nextbirz-app";
    config = createDefaultConfig(projectName);
    if (options.preset) {
      config.architecture.preset = options.preset;
    }
    targetDir = targetDir ?? projectName;
  } else {
    // 1. Project Configuration
    const name = unwrapPrompt(
      await p.text({
        message: "Project name",
        placeholder: "my-nextbirz-app",
        initialValue: targetDir ?? "my-nextbirz-app",
        validate(value) {
          if (!value || !value.trim()) return "Project name is required";
          if (!isSafeProjectName(value.trim())) {
            return "Use a valid package/folder name without path traversal (.. or slashes)";
          }
          return undefined;
        },
      }),
    ).trim();

    targetDir = targetDir ?? name;

    const description = unwrapPrompt(
      await p.text({
        message: "Project description",
        initialValue: "Next.js application generated with NextBirz",
      }),
    );

    const packageManager = unwrapPrompt(
      await p.select<PackageManager>({
        message: "Package manager",
        options: [
          { value: "pnpm", label: "pnpm", hint: "fast, disk-efficient (recommended)" },
          { value: "npm", label: "npm" },
          { value: "yarn", label: "yarn" },
          { value: "bun", label: "bun" },
        ],
      }),
    );

    const language = unwrapPrompt(
      await p.select<Language>({
        message: "Language",
        options: [
          { value: "typescript", label: "TypeScript", hint: "strict mode enabled (recommended)" },
          { value: "javascript", label: "JavaScript" },
        ],
      }),
    );

    const nextVersion = unwrapPrompt(
      await p.select<NextVersion>({
        message: "Next.js release line",
        options: [
          { value: "16", label: "Next.js 16 (16.5.3 Active LTS)", hint: "proxy.ts + Turbopack + ESLint 9" },
          { value: "15", label: "Next.js 15 (15.5.31 Maintenance LTS)", hint: "middleware.ts" },
        ],
      }),
    );

    const srcDir = unwrapPrompt(
      await p.confirm({
        message: "Use src/ directory?",
        initialValue: true,
      }),
    );

    const importAlias = unwrapPrompt(
      await p.text({
        message: "Import alias",
        initialValue: "@/*",
        validate(v) {
          if (!v || !v.endsWith("/*")) return "Import alias must end with /* (e.g. @/*)";
          return undefined;
        },
      }),
    );

    const eslint = unwrapPrompt(await p.confirm({ message: "Configure ESLint?", initialValue: true }));
    const prettier = unwrapPrompt(await p.confirm({ message: "Configure Prettier?", initialValue: true }));

    // 2. Architecture Selection
    const presets = listArchitecturePresets();
    const architecturePreset = unwrapPrompt(
      await p.select<ArchitecturePreset>({
        message: "Architecture preset",
        initialValue: options.preset ?? "feature-based",
        options: presets.map((preset) => ({
          value: preset.id,
          label: preset.name,
          hint: preset.summary,
        })),
      }),
    );

    const customDirectories: Record<string, string> = {};
    if (architecturePreset === "custom") {
      const validateDir = (v: string | undefined) => {
        if (!v || !isSafeRelativeDirectory(v)) {
          return "Enter a safe relative directory inside the project (no '..' or absolute paths)";
        }
        return undefined;
      };
      const featuresDir = unwrapPrompt(
        await p.text({
          message: "Custom features/modules folder name",
          initialValue: "features",
          validate: validateDir,
        }),
      );
      const componentsDir = unwrapPrompt(
        await p.text({
          message: "Custom components folder name",
          initialValue: "components",
          validate: validateDir,
        }),
      );
      customDirectories.features = featuresDir;
      customDirectories.components = componentsDir;
    }

    // 3. Database & ORM (compatibility-filtered!)
    const dbProvider = unwrapPrompt(
      await p.select<DatabaseProvider>({
        message: "Database",
        options: [
          { value: "none", label: "No database" },
          { value: "postgresql", label: "PostgreSQL" },
          { value: "mysql", label: "MySQL" },
          { value: "mariadb", label: "MariaDB" },
          { value: "sqlite", label: "SQLite" },
          { value: "mongodb", label: "MongoDB" },
          { value: "mssql", label: "Microsoft SQL Server" },
        ],
      }),
    );

    let ormProvider: OrmProvider = "none";
    if (dbProvider !== "none") {
      const compatibleOrms = getCompatibleOrms(dbProvider);
      const ormLabels: Record<OrmProvider, { label: string; hint?: string }> = {
        prisma: { label: "Prisma ORM", hint: "Prisma 7 prisma.config.ts & driver adapters" },
        drizzle: { label: "Drizzle ORM", hint: "Lightweight SQL-first ORM" },
        typeorm: { label: "TypeORM" },
        mongoose: { label: "Mongoose", hint: "MongoDB ODM" },
        native: { label: "Native database driver (No ORM)" },
        none: { label: "Skip ORM setup" },
      };
      ormProvider = unwrapPrompt(
        await p.select<OrmProvider>({
          message: `ORM for ${dbProvider}`,
          options: compatibleOrms.map((o) => ({
            value: o,
            label: ormLabels[o].label,
            hint: ormLabels[o].hint,
          })),
        }),
      );
    }

    // 4. Authentication
    const compatibleAuth = getCompatibleAuthProviders(dbProvider, ormProvider);
    const authLabels: Record<AuthProvider, { label: string; hint?: string }> = {
      none: { label: "No authentication" },
      "better-auth": { label: "Better Auth", hint: "Modern database-backed TypeScript auth" },
      authjs: { label: "Auth.js (NextAuth v5)", hint: "80+ OAuth providers" },
      clerk: { label: "Clerk", hint: "Managed auth + prebuilt UI" },
      "supabase-auth": { label: "Supabase Auth", hint: "SSR cookie auth" },
      custom: { label: "Custom authentication scaffolding", hint: "Signed HTTP-only JWT cookies" },
    };
    const authProvider = unwrapPrompt(
      await p.select<AuthProvider>({
        message: "Authentication",
        options: compatibleAuth.map((a) => ({
          value: a,
          label: authLabels[a].label,
          hint: authLabels[a].hint,
        })),
      }),
    );

    // 5. Styling & UI Component Library
    const stylingFramework = unwrapPrompt(
      await p.select<StylingFramework>({
        message: "Styling framework",
        options: [
          { value: "tailwind", label: "Tailwind CSS v4", hint: "CSS-first @tailwindcss/postcss" },
          { value: "css-modules", label: "CSS Modules" },
          { value: "sass", label: "Sass / SCSS" },
          { value: "styled-components", label: "Styled Components" },
          { value: "emotion", label: "Emotion" },
          { value: "vanilla-extract", label: "Vanilla Extract" },
        ],
      }),
    );

    const compatibleUi = getCompatibleComponentLibraries(stylingFramework);
    const uiLabels: Record<ComponentLibrary, string> = {
      none: "No UI component library",
      shadcn: "shadcn/ui",
      radix: "Radix UI Themes",
      mantine: "Mantine",
      mui: "Material UI (MUI)",
      chakra: "Chakra UI",
    };
    const componentLibrary = unwrapPrompt(
      await p.select<ComponentLibrary>({
        message: "UI component library",
        options: compatibleUi.map((lib) => ({ value: lib, label: uiLabels[lib] })),
      }),
    );

    // 6. State Management (Client & Server separated)
    const clientState = unwrapPrompt(
      await p.select<ClientState>({
        message: "Client state management",
        options: [
          { value: "none", label: "None" },
          { value: "zustand", label: "Zustand" },
          { value: "redux-toolkit", label: "Redux Toolkit" },
          { value: "jotai", label: "Jotai" },
          { value: "react-context", label: "React Context" },
        ],
      }),
    );

    const serverState = unwrapPrompt(
      await p.select<ServerState>({
        message: "Server state management",
        options: [
          { value: "none", label: "None" },
          { value: "tanstack-query", label: "TanStack Query" },
          { value: "swr", label: "SWR" },
        ],
      }),
    );

    // 7. Forms & Validation
    const formLibrary = unwrapPrompt(
      await p.select<FormLibrary>({
        message: "Form handling",
        options: [
          { value: "native", label: "Native React forms" },
          { value: "react-hook-form", label: "React Hook Form" },
          { value: "tanstack-form", label: "TanStack Form" },
        ],
      }),
    );

    const validation = unwrapPrompt(
      await p.select<ValidationLibrary>({
        message: "Validation library",
        options: [
          { value: "zod", label: "Zod" },
          { value: "valibot", label: "Valibot" },
          { value: "yup", label: "Yup" },
          { value: "none", label: "None" },
        ],
      }),
    );

    // 8. API & Backend
    const apiOptions: Array<{ value: ApiParadigm; label: string }> = [
      { value: "route-handlers", label: "Next.js Route Handlers" },
      { value: "server-actions", label: "Server Actions" },
      ...(language === "typescript" ? [{ value: "trpc" as const, label: "tRPC v11" }] : []),
      { value: "rest-client", label: "REST API Client" },
      { value: "graphql-client", label: "GraphQL Client" },
      { value: "external-backend", label: "External Backend Integration" },
    ];
    const apiParadigms = unwrapPrompt(
      await p.multiselect<ApiParadigm>({
        message: "API & backend paradigms",
        initialValues: ["route-handlers"],
        options: apiOptions,
        required: false,
      }),
    );

    const apiClient = unwrapPrompt(
      await p.select<ApiClient>({
        message: "HTTP API client",
        options: [
          { value: "fetch", label: "Native Fetch (typed wrapper)" },
          { value: "axios", label: "Axios" },
          { value: "none", label: "None" },
        ],
      }),
    );

    // 9. Testing
    const unitTest = unwrapPrompt(
      await p.select<UnitTestFramework>({
        message: "Unit testing framework",
        options: [
          { value: "vitest", label: "Vitest" },
          { value: "jest", label: "Jest" },
          { value: "none", label: "None" },
        ],
      }),
    );

    const e2eTest = unwrapPrompt(
      await p.select<E2ETestFramework>({
        message: "End-to-end testing framework",
        options: [
          { value: "none", label: "None" },
          { value: "playwright", label: "Playwright" },
          { value: "cypress", label: "Cypress" },
        ],
      }),
    );

    const reactTestingLibrary =
      unitTest !== "none"
        ? unwrapPrompt(await p.confirm({ message: "Include React Testing Library?", initialValue: true }))
        : false;

    // 10. Logging & Monitoring
    const logger = unwrapPrompt(
      await p.select<LoggerProvider>({
        message: "Logging",
        options: [
          { value: "console", label: "Console logging only" },
          { value: "pino", label: "Pino" },
          { value: "winston", label: "Winston" },
        ],
      }),
    );

    const monitoring = unwrapPrompt(
      await p.multiselect<MonitoringProvider>({
        message: "Monitoring integrations (optional)",
        options: [
          { value: "sentry", label: "Sentry" },
          { value: "opentelemetry", label: "OpenTelemetry" },
        ],
        required: false,
      }),
    );

    // 11. Developer Tools
    const selectedDevtools = unwrapPrompt(
      await p.multiselect<string>({
        message: "Additional developer tools (optional)",
        initialValues: ["envValidation", "securityHeaders"],
        options: [
          { value: "envValidation", label: "Environment variable validation" },
          { value: "securityHeaders", label: "Security headers configuration" },
          { value: "docker", label: "Docker & Docker Compose" },
          { value: "githubActions", label: "GitHub Actions CI/CD" },
          { value: "husky", label: "Husky Git hooks" },
          { value: "lintStaged", label: "lint-staged" },
          { value: "commitlint", label: "Commitlint" },
          { value: "dependabot", label: "Dependabot" },
          { value: "changesets", label: "Changesets" },
          { value: "storybook", label: "Storybook" },
          { value: "bundleAnalyzer", label: "Bundle analysis" },
          { value: "openApi", label: "OpenAPI documentation route" },
        ],
        required: false,
      }),
    );

    const dtSet = new Set(selectedDevtools);

    config = normalizeConfig({
      project: {
        name: path.basename(name),
        description,
        packageManager,
        language,
        nextVersion,
        srcDir,
        importAlias,
        eslint,
        prettier,
      },
      architecture: {
        preset: architecturePreset,
        directories: customDirectories,
      },
      database: { provider: dbProvider, orm: ormProvider },
      authentication: { provider: authProvider },
      styling: { framework: stylingFramework, componentLibrary },
      stateManagement: { client: clientState, server: serverState },
      forms: { library: formLibrary, validation },
      api: { paradigms: apiParadigms, client: apiClient },
      testing: { unit: unitTest, e2e: e2eTest, reactTestingLibrary },
      logging: { logger, monitoring },
      devtools: {
        docker: dtSet.has("docker"),
        husky: dtSet.has("husky"),
        lintStaged: dtSet.has("lintStaged"),
        commitlint: dtSet.has("commitlint"),
        githubActions: dtSet.has("githubActions"),
        dependabot: dtSet.has("dependabot"),
        changesets: dtSet.has("changesets"),
        storybook: dtSet.has("storybook"),
        bundleAnalyzer: dtSet.has("bundleAnalyzer"),
        envValidation: dtSet.has("envValidation"),
        openApi: dtSet.has("openApi"),
        securityHeaders: dtSet.has("securityHeaders"),
      },
    });
  }

  // Compatibility Check
  const compat = validateCompatibility(config);
  for (const warn of compat.warnings) {
    p.log.warn(`${pc.yellow(`[${warn.code}]`)} ${warn.message}`);
  }
  if (!compat.valid) {
    for (const err of compat.errors) {
      p.log.error(`${pc.red(`[${err.code}]`)} ${err.message}`);
      if (err.suggestion) p.log.info(`  Suggestion: ${err.suggestion}`);
    }
    process.exit(1);
  }

  const resolvedTargetDir = path.resolve(process.cwd(), targetDir ?? config.project.name);

  if (options.dryRun) {
    const result = generateProject(config, resolvedTargetDir, { dryRun: true, overwrite: options.overwrite });
    p.note(
      result.flush.written.map((f) => `  + ${f}`).join("\n"),
      `Dry Run (${result.flush.written.length} files would be created in ${resolvedTargetDir})`,
    );
    p.outro("Dry run complete. No files were written.");
    return;
  }

  // Check for existing-file conflicts before writing and require explicit confirmation
  let allowOverwrite = Boolean(options.overwrite);
  if (!allowOverwrite && !options.yes && process.stdin.isTTY) {
    const preview = planProjectGeneration(config).vfs.flushToDisk(resolvedTargetDir, {
      dryRun: true,
      overwrite: false,
    });
    if (preview.conflicts.length > 0) {
      p.log.warn(
        `Detected ${preview.conflicts.length} existing file(s) in ${pc.cyan(resolvedTargetDir)}: ${preview.conflicts.slice(0, 5).join(", ")}${preview.conflicts.length > 5 ? " ..." : ""}`,
      );
      allowOverwrite = unwrapPrompt(
        await p.confirm({
          message: "Overwrite existing files? (Choose No to keep existing files intact)",
          initialValue: false,
        }),
      );
    }
  }

  const spinner = p.spinner();
  spinner.start("Scaffolding NextBirz project...");
  const result = generateProject(config, resolvedTargetDir, {
    dryRun: false,
    overwrite: allowOverwrite,
  });
  spinner.stop(`Generated ${result.flush.written.length} files in ${pc.cyan(resolvedTargetDir)}`);

  if (result.flush.skipped.length > 0) {
    p.log.warn(
      `Skipped ${result.flush.skipped.length} existing file(s) to avoid overwriting user code: ${result.flush.skipped.join(", ")}`,
    );
  }

  if (!options.skipInstall && fs.existsSync(path.join(resolvedTargetDir, "package.json"))) {
    const shouldInstall = options.yes
      ? false
      : unwrapPrompt(
          await p.confirm({
            message: `Install dependencies now using ${config.project.packageManager}?`,
            initialValue: false,
          }),
        );

    if (shouldInstall) {
      const installSpinner = p.spinner();
      installSpinner.start(`Running ${config.project.packageManager} install...`);
      // Use strict allowlist + argument array (never concatenate shell strings from user input)
      const { command, args } = buildInstallInvocation(config.project.packageManager);
      const proc = spawnSync(command, args, {
        cwd: resolvedTargetDir,
        stdio: "inherit",
        shell: false,
      });
      if (proc.status === 0) {
        installSpinner.stop("Dependencies installed successfully.");
      } else {
        installSpinner.stop(pc.yellow("Dependency installation exited with errors. Run install manually."));
      }
    }
  }

  const pm = config.project.packageManager;
  const runCmd = pm === "npm" ? "npm run" : pm;
  const nextSteps = [
    `cd ${path.relative(process.cwd(), resolvedTargetDir) || "."}`,
    `${pm} install`,
    `${runCmd} dev`,
    ...result.postInstallNotes,
  ];

  p.note(nextSteps.map((line) => `  ${line}`).join("\n"), "Next Steps");
  p.outro(pc.green("NextBirz project ready!"));
}
