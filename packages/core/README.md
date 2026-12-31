# @nextbirz/core

Core project generation orchestrator, path-safe `VirtualFileSystem` (with dry-run and conflict detection), and `runProjectDoctor` diagnostics engine for NextBirz.

## Installation

```bash
npm install @nextbirz/core
```

## Public Exports

- **Project Orchestration**: `planProjectGeneration`, `generateProject`
- **Safe File Staging**: `VirtualFileSystem` (blocks path traversal, prevents empty folders, refuses silent overwrites)
- **Project Diagnostics**: `runProjectDoctor`

## Usage

```ts
import { defineConfig } from "@nextbirz/config";
import { planProjectGeneration, generateProject, runProjectDoctor } from "@nextbirz/core";

const config = defineConfig({
  name: "my-app",
  architecture: "feature-based",
  database: { provider: "postgresql", orm: "prisma" },
});

// In-memory dry plan
const plan = planProjectGeneration(config);
console.log(plan.vfs.listFiles());

// Write safely to disk
generateProject(config, "./my-app", { dryRun: false, overwrite: false });

// Audit an existing project
const report = await runProjectDoctor("./my-app");
console.log(report.healthy);
```

## Requirements & Dependencies

- **Node.js**: `>= 20.0.0` (ESM only)
- **TypeScript**: Full `.d.ts` declarations bundled
- **Dependencies**: `@nextbirz/config`, `@nextbirz/compatibility`, `@nextbirz/architecture`, `@nextbirz/templates`, `@nextbirz/integrations`
- **Peer Dependencies**: None

## Links

- Documentation: https://github.com/Bakeer27/NextBirz#readme
- Issues: https://github.com/Bakeer27/NextBirz/issues
- License: MIT
