# @nextbirz/integrations

Modular integration contributors for NextBirz covering Databases, ORMs, Authentication, Styling & UI Libraries, State Management, Forms & Validation, API paradigms, Testing, Logging/Monitoring, and Developer Tools.

## Installation

```bash
npm install @nextbirz/integrations
```

## Public Exports

- **Orchestrator**: `collectAllIntegrations`, `mergeContributions`, `createEmptyContribution`
- **Domain Contributors**: `contributeDatabase`, `contributeAuth`, `contributeStylingAndUi`, `contributeStateFormsApi`, `contributeTestingLoggingDevtools`

## Usage

```ts
import { defineConfig } from "@nextbirz/config";
import { resolveArchitecturePaths } from "@nextbirz/architecture";
import { collectAllIntegrations } from "@nextbirz/integrations";

const config = defineConfig({
  name: "my-app",
  database: { provider: "sqlite", orm: "drizzle" },
  authentication: { provider: "better-auth" },
});

const contribution = collectAllIntegrations(config, resolveArchitecturePaths(config));
console.log(Object.keys(contribution.files));
```

## Requirements & Dependencies

- **Node.js**: `>= 20.0.0` (ESM only)
- **TypeScript**: Full `.d.ts` declarations bundled
- **Dependencies**: `@nextbirz/config`, `@nextbirz/architecture`, `@nextbirz/compatibility`, `@nextbirz/templates`
- **Peer Dependencies**: None

## Links

- Documentation: https://github.com/Bakeer27/NextBirz#readme
- Issues: https://github.com/Bakeer27/NextBirz/issues
- License: MIT
