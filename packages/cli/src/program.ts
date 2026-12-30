import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import * as p from "@clack/prompts";
import { Command } from "commander";
import pc from "picocolors";
import {
  findConfigFile,
  loadConfig,
  validateConfig,
  type ArchitecturePreset,
} from "@nextbirz/config";
import {
  NEXT_VERSION_MAP,
  listIntegrations,
  validateCompatibility,
} from "@nextbirz/compatibility";
import {
  assertPathWithinRoot,
  assertSafeArchitectureName,
  createCustomArchitectureTemplate,
  getArchitecturePreset,
  listArchitecturePresets,
  resolveArchitecturePaths,
  validateCustomArchitectureJson,
} from "@nextbirz/architecture";
import { runProjectDoctor } from "@nextbirz/core";
import { planCodeGeneration, runGenerator, type GeneratorKind } from "@nextbirz/generators";
import { runInitWizard } from "./wizard.js";

const VALID_GENERATORS: GeneratorKind[] = [
  "module",
  "component",
  "hook",
  "service",
  "schema",
  "page",
  "api",
  "test",
];

export function createCliProgram(): Command {
  const program = new Command();

  program
    .name("nextbirz")
    .description("NextBirz — Configurable Next.js Project Architecture & Scaffolding Framework")
    .version("1.0.0");

  // === init ===
  program
    .command("init [directory]")
    .description("Create a new Next.js project with NextBirz interactive wizard")
    .option("-y, --yes", "Use default configuration without interactive prompts")
    .option("--dry-run", "Preview files to be generated without writing to disk")
    .option("--skip-install", "Skip dependency installation")
    .option("--force", "Overwrite conflicting files if target directory already exists")
    .option("-c, --config <path>", "Create project from an existing nextbirz.config file")
    .option(
      "-p, --preset <preset>",
      "Architecture preset (standard, feature-based, clean-architecture, modular-monolith, custom)",
    )
    .action(async (directory: string | undefined, opts) => {
      await runInitWizard({
        targetDir: directory,
        yes: Boolean(opts.yes),
        dryRun: Boolean(opts.dryRun),
        skipInstall: Boolean(opts.skipInstall),
        configPath: opts.config as string | undefined,
        preset: opts.preset as ArchitecturePreset | undefined,
        overwrite: Boolean(opts.force),
      });
    });

  // === generate ===
  program
    .command("generate <type> <name>")
    .alias("g")
    .description(
      `Generate architecture-aware code (${VALID_GENERATORS.join(", ")})`,
    )
    .option("-f, --feature <feature>", "Target feature or module name")
    .option("--client", "Mark generated React component with 'use client'")
    .option("--dry-run", "Preview generated files without writing to disk")
    .option("--force", "Overwrite existing files")
    .action(async (type: string, name: string, opts) => {
      if (!VALID_GENERATORS.includes(type as GeneratorKind)) {
        console.error(
          pc.red(`Unknown generator "${type}". Supported generators: ${VALID_GENERATORS.join(", ")}`),
        );
        process.exit(1);
      }

      const cwd = process.cwd();
      const loaded = await loadConfig(cwd);
      const genOptions = {
        feature: opts.feature as string | undefined,
        client: Boolean(opts.client),
        dryRun: Boolean(opts.dryRun),
        overwrite: Boolean(opts.force),
      };

      // Prompt for explicit confirmation before overwriting existing files in interactive sessions
      if (!genOptions.overwrite && !genOptions.dryRun && process.stdin.isTTY) {
        const preview = planCodeGeneration(loaded.config, type as GeneratorKind, name, genOptions)
          .flushToDisk(cwd, { dryRun: true, overwrite: false });
        if (preview.conflicts.length > 0) {
          const confirmed = await p.confirm({
            message: `Overwrite ${preview.conflicts.length} existing file(s) (${preview.conflicts.join(", ")})?`,
            initialValue: false,
          });
          if (!p.isCancel(confirmed) && confirmed) {
            genOptions.overwrite = true;
          }
        }
      }

      const result = runGenerator(loaded.config, cwd, type as GeneratorKind, name, genOptions);

      const prefix = result.flush.dryRun ? "[dry-run] would create" : "created";
      for (const file of result.flush.written) {
        console.log(`${pc.green("+")} ${prefix} ${pc.cyan(file)}`);
      }
      for (const file of result.flush.skipped) {
        console.log(`${pc.yellow("~")} skipped existing file ${pc.dim(file)} (pass --force to overwrite)`);
      }
    });

  // === config ===
  const configCmd = program
    .command("config")
    .description("Inspect and validate NextBirz configuration")
    .action(async () => {
      const loaded = await loadConfig(process.cwd());
      console.log(pc.bold(`Config: ${loaded.filePath}`));
      console.log(JSON.stringify(loaded.config, null, 2));
    });

  configCmd
    .command("list")
    .description("List resolved NextBirz configuration values")
    .action(async () => {
      const loaded = await loadConfig(process.cwd());
      const c = loaded.config;
      const rows: Array<[string, string]> = [
        ["Project", `${c.project.name} (Next.js ${c.project.nextVersion}, ${c.project.language})`],
        ["Architecture", `${c.architecture.preset} (srcDir=${c.project.srcDir}, alias=${c.project.importAlias})`],
        ["Database / ORM", `${c.database.provider} / ${c.database.orm}`],
        ["Authentication", c.authentication.provider],
        ["Styling / UI", `${c.styling.framework} / ${c.styling.componentLibrary}`],
        ["State", `client=${c.stateManagement.client}, server=${c.stateManagement.server}`],
        ["Forms / Validation", `${c.forms.library} / ${c.forms.validation}`],
        ["API", `${c.api.paradigms.join(", ") || "none"} (client=${c.api.client})`],
        ["Testing", `unit=${c.testing.unit}, e2e=${c.testing.e2e}, rtl=${c.testing.reactTestingLibrary}`],
        ["Logging", `logger=${c.logging.logger}, monitoring=${c.logging.monitoring.join(", ") || "none"}`],
      ];
      for (const [k, v] of rows) {
        console.log(`${pc.bold(k.padEnd(20))} ${pc.cyan(v)}`);
      }
    });

  configCmd
    .command("validate")
    .description("Validate nextbirz.config schema and technology compatibility")
    .action(async () => {
      const cwd = process.cwd();
      const file = findConfigFile(cwd);
      if (!file) {
        console.error(pc.red("No nextbirz.config file found in the current directory."));
        process.exit(1);
      }
      const loaded = await loadConfig(cwd, file);
      const schemaResult = validateConfig(loaded.config);
      const compatResult = validateCompatibility(loaded.config);

      if (!schemaResult.valid) {
        console.error(pc.red("Schema validation failed:"));
        for (const err of schemaResult.errors) {
          console.error(`  - ${err.path}: ${err.message}`);
        }
        process.exit(1);
      }

      if (!compatResult.valid) {
        console.error(pc.red("Compatibility validation failed:"));
        for (const err of compatResult.errors) {
          console.error(`  - [${err.code}] ${err.message}`);
        }
        process.exit(1);
      }

      for (const warn of compatResult.warnings) {
        console.log(pc.yellow(`! [${warn.code}] ${warn.message}`));
      }
      console.log(pc.green(`✓ ${path.basename(file)} is valid and all selected technologies are compatible.`));
    });

  // === architecture ===
  const archCmd = program
    .command("architecture")
    .description("Inspect and create NextBirz architecture presets");

  archCmd
    .command("list")
    .description("List available architecture presets")
    .action(() => {
      for (const preset of listArchitecturePresets()) {
        console.log(`${pc.bold(pc.cyan(preset.id.padEnd(20)))} ${preset.name}`);
        console.log(`  ${pc.dim(preset.summary)}`);
      }
    });

  archCmd
    .command("info <preset>")
    .description("Show detailed directory layout and boundaries for an architecture preset")
    .action((presetName: string) => {
      const validIds = listArchitecturePresets().map((x) => x.id);
      if (!validIds.includes(presetName as ArchitecturePreset)) {
        console.error(pc.red(`Unknown preset "${presetName}". Available: ${validIds.join(", ")}`));
        process.exit(1);
      }
      const def = getArchitecturePreset(presetName as ArchitecturePreset);
      console.log(pc.bold(pc.cyan(def.name)));
      console.log(def.description);
      console.log("\nDirectories:");
      for (const [key, val] of Object.entries(def.directories)) {
        console.log(`  ${key.padEnd(18)} -> ${pc.green(val)}`);
      }
      if (def.boundaries.length > 0) {
        console.log("\nModule Boundaries:");
        for (const b of def.boundaries) {
          console.log(`  - ${b.from} cannot import [${b.cannotImport.join(", ")}]: ${b.reason}`);
        }
      }
    });

  archCmd
    .command("create <name>")
    .description("Create a reusable custom architecture preset JSON template")
    .option("-o, --output <dir>", "Output directory", ".nextbirz/architectures")
    .option("--force", "Overwrite existing architecture preset file")
    .action(async (name: string, opts) => {
      const cwd = process.cwd();
      const safeName = assertSafeArchitectureName(name);
      const outDir = assertPathWithinRoot(cwd, opts.output as string);
      const outFile = assertPathWithinRoot(cwd, path.join(outDir, `${safeName}.architecture.json`));

      if (fs.existsSync(outFile) && !opts.force) {
        let shouldOverwrite = false;
        if (process.stdin.isTTY) {
          const answer = await p.confirm({
            message: `Architecture file already exists (${path.relative(cwd, outFile)}). Overwrite?`,
            initialValue: false,
          });
          shouldOverwrite = !p.isCancel(answer) && Boolean(answer);
        }
        if (!shouldOverwrite) {
          console.error(pc.red(`Architecture file already exists: ${outFile} (pass --force to overwrite)`));
          process.exit(1);
        }
      }

      const content = createCustomArchitectureTemplate(safeName, {});
      validateCustomArchitectureJson(JSON.parse(content), cwd);
      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(outFile, content, "utf-8");
      console.log(pc.green(`✓ Created custom architecture preset at ${outFile}`));
    });

  archCmd
    .command("validate <file>")
    .description("Validate a custom architecture JSON file and ensure paths stay inside the project")
    .action((file: string) => {
      const cwd = process.cwd();
      const filePath = assertPathWithinRoot(cwd, file);
      if (!fs.existsSync(filePath)) {
        console.error(pc.red(`Architecture file not found: ${filePath}`));
        process.exit(1);
      }
      const raw = JSON.parse(fs.readFileSync(filePath, "utf-8")) as unknown;
      const validated = validateCustomArchitectureJson(raw, cwd);
      console.log(
        pc.green(`✓ Architecture "${validated.name}" is valid and all directory paths stay within the project root.`),
      );
    });

  // === ui ===
  program
    .command("ui")
    .description("Launch NextBirz Visual Studio UI locally to create projects from your browser")
    .option("-p, --port <port>", "Local port for NextBirz Studio", "3333")
    .action((opts) => {
      const portNum = Number.parseInt(String(opts.port), 10);
      if (!Number.isInteger(portNum) || portNum < 1024 || portNum > 65535) {
        console.error(pc.red(`Invalid port "${String(opts.port)}". Choose an integer between 1024 and 65535.`));
        process.exit(1);
      }

      // Locate apps/docs relative to the built CLI package (monorepo checkout)
      const cliDir = path.dirname(fileURLToPath(import.meta.url));
      const docsDir = path.resolve(cliDir, "../../../apps/docs");
      const nextBin = path.resolve(docsDir, "node_modules/next/dist/bin/next");

      if (!fs.existsSync(docsDir) || !fs.existsSync(nextBin)) {
        console.error(
          pc.red(
            `NextBirz Studio UI app was not found at ${docsDir}. Run \`pnpm install\` inside the NextBirz workspace first.`,
          ),
        );
        process.exit(1);
      }

      const targetBaseDir = process.cwd();
      const useProductionStart = fs.existsSync(path.join(docsDir, ".next/BUILD_ID"));
      const nextMode = useProductionStart ? "start" : "dev";

      console.log(pc.bold(pc.cyan("\n  NextBirz Visual Studio\n")));
      console.log(`  URL:          ${pc.green(`http://localhost:${portNum}/studio`)}`);
      console.log(`  Output Base:  ${pc.cyan(targetBaseDir)}`);
      console.log(`  Mode:         ${pc.dim(useProductionStart ? "production build" : "dev server")}`);
      console.log(pc.dim("\n  Press Ctrl+C to stop NextBirz Studio.\n"));

      // Invoke Node directly on Next's JS entrypoint with an argument array (no shell interpolation)
      const child = spawn(
        process.execPath,
        [nextBin, nextMode, "-p", String(portNum), "-H", "127.0.0.1"],
        {
          cwd: docsDir,
          stdio: "inherit",
          shell: false,
          env: {
            ...process.env,
            NEXTBIRZ_LOCAL_UI: "1",
            NEXTBIRZ_UI_CWD: targetBaseDir,
          },
        },
      );

      child.on("exit", (code) => {
        process.exit(code ?? 0);
      });
    });

  // === doctor ===
  program
    .command("doctor")
    .description("Diagnose project configuration, dependencies, and Next.js conventions")
    .action(async () => {
      const report = await runProjectDoctor(process.cwd());
      console.log(pc.bold("NextBirz Project Doctor\n"));
      for (const check of report.checks) {
        const icon =
          check.status === "pass"
            ? pc.green("✓")
            : check.status === "warn"
              ? pc.yellow("!")
              : pc.red("✗");
        console.log(`  ${icon} ${pc.bold(check.name)}: ${check.message}`);
      }
      console.log("");
      if (!report.healthy) {
        console.error(pc.red("Doctor detected issues that need attention."));
        process.exit(1);
      }
      console.log(pc.green("All checks passed."));
    });

  // === update ===
  program
    .command("update")
    .description("Check supported Next.js & integration metadata versions in NextBirz")
    .action(() => {
      console.log(pc.bold("NextBirz Supported Release Targets\n"));
      console.log(`  Next.js 16 (Active LTS):      ${pc.cyan(NEXT_VERSION_MAP["16"].next)}`);
      console.log(`  Next.js 15 (Maintenance LTS): ${pc.cyan(NEXT_VERSION_MAP["15"].next)}`);
      console.log(`  Registered integrations:      ${pc.cyan(String(listIntegrations().length))}`);
      console.log(`\nRun ${pc.cyan("pnpm up nextbirz")} or ${pc.cyan("npx create-nextbirz@latest")} to use the latest templates.`);
    });

  // === info ===
  program
    .command("info")
    .description("Display environment and current NextBirz project information")
    .action(async () => {
      console.log(pc.bold("NextBirz Environment Info\n"));
      console.log(`  NextBirz CLI:  ${pc.cyan("1.0.0")}`);
      console.log(`  Node.js:       ${pc.cyan(process.version)}`);
      console.log(`  Platform:      ${pc.cyan(`${process.platform} (${process.arch})`)}`);
      console.log(`  Working Dir:   ${pc.cyan(process.cwd())}`);
      const cfg = findConfigFile(process.cwd());
      if (cfg) {
        const loaded = await loadConfig(process.cwd(), cfg);
        const resolved = resolveArchitecturePaths(loaded.config);
        console.log(`  Project:       ${pc.green(loaded.config.project.name)}`);
        console.log(`  Architecture:  ${pc.green(loaded.config.architecture.preset)} (${resolved.dirs.app})`);
        console.log(`  Next.js Line:  ${pc.green(`v${loaded.config.project.nextVersion}`)} (${resolved.proxyFile})`);
      } else {
        console.log(`  Project:       ${pc.dim("Not inside a NextBirz project")}`);
      }
    });

  return program;
}
