# @nextbirz/architecture

Configuration-driven architecture presets (`standard`, `feature-based`, `clean-architecture`, `modular-monolith`, `custom`), path resolver, naming utilities, and custom architecture JSON validator for NextBirz.

## Installation

```bash
npm install @nextbirz/architecture
```

## Public Exports

- **Presets**: `ARCHITECTURE_PRESETS`, `getArchitecturePreset`, `listArchitecturePresets`
- **Path & Naming Resolution**: `resolveArchitecturePaths`, `toImportPath`, `formatFileName`, `toKebabCase`, `toCamelCase`, `toPascalCase`
- **Custom Architecture Safety**: `createCustomArchitectureTemplate`, `validateCustomArchitectureJson`, `assertSafeArchitectureName`, `assertPathWithinRoot`

## Usage

```ts
import { createDefaultConfig } from "@nextbirz/config";
import { resolveArchitecturePaths, validateCustomArchitectureJson } from "@nextbirz/architecture";

const paths = resolveArchitecturePaths(createDefaultConfig("my-app"));
console.log(paths.dirs.app); // "src/app"
console.log(paths.proxyFile); // "src/proxy.ts" (Next.js 16)

validateCustomArchitectureJson(
  { name: "team-layout", preset: "custom", directories: { features: "domains" } },
  process.cwd(),
);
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
