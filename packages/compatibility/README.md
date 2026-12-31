# @nextbirz/compatibility

Integration metadata registry (50 integrations across Next.js 16 and 15) and pre-generation technology compatibility validation engine for NextBirz.

## Installation

```bash
npm install @nextbirz/compatibility
```

## Public Exports

- **Registry**: `INTEGRATION_REGISTRY`, `NEXT_VERSION_MAP`, `getIntegrationMeta`, `listIntegrations`
- **Validation**: `validateCompatibility`, `resolveSelectedIntegrations`
- **Dynamic Filters**: `getCompatibleOrms`, `getCompatibleComponentLibraries`, `getCompatibleAuthProviders`

## Usage

```ts
import { defineConfig } from "@nextbirz/config";
import { validateCompatibility, getCompatibleOrms } from "@nextbirz/compatibility";

console.log(getCompatibleOrms("mongodb")); // ["prisma", "typeorm", "mongoose", "native", "none"]

const report = validateCompatibility(
  defineConfig({
    name: "my-app",
    database: { provider: "postgresql", orm: "mongoose" },
  }),
);

console.log(report.valid); // false
console.log(report.errors[0]?.code); // "INCOMPATIBLE_ORM_DATABASE"
```

## Requirements & Dependencies

- **Node.js**: `>= 20.0.0` (ESM only)
- **TypeScript**: Full `.d.ts` declarations bundled
- **Dependencies**: `@nextbirz/config`
- **Peer Dependencies**: None

## Links

- Documentation: https://github.com/Bakeer27/NextBirz#readme
- Issues: https://github.com/Bakeer27/NextBirz/issues
- License: MIT
