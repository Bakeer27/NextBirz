#!/usr/bin/env node
import { Command } from "commander";
import { runInitWizard, type WizardOptions } from "nextbirz";

const program = new Command();

program
  .name("create-nextbirz")
  .description("Create a new Next.js application powered by NextBirz")
  .version("1.0.0")
  .argument("[directory]", "Target project directory")
  .option("-y, --yes", "Use default configuration without interactive prompts")
  .option("--dry-run", "Preview files without writing to disk")
  .option("--skip-install", "Skip installing dependencies")
  .option("--force", "Overwrite existing files")
  .option("-c, --config <path>", "Generate from an existing nextbirz.config file")
  .option("-p, --preset <preset>", "Architecture preset")
  .action(async (directory: string | undefined, opts) => {
    await runInitWizard({
      targetDir: directory,
      yes: Boolean(opts.yes),
      dryRun: Boolean(opts.dryRun),
      skipInstall: Boolean(opts.skipInstall),
      configPath: opts.config as string | undefined,
      preset: opts.preset as WizardOptions["preset"],
      overwrite: Boolean(opts.force),
    });
  });

program.parseAsync(process.argv).catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
