# @nextbirz/config

Versioned Zod v4 configuration schemas, defaults, safe path/name validators, and static config loader for the NextBirz framework.

## Installation

```bash
npm install @nextbirz/config
```

## Public Exports

- **Schemas & Types**: `NextBirzConfigSchema`, `ProjectConfigSchema`, `ArchitectureConfigSchema`, `DatabaseConfigSchema`, `AuthenticationConfigSchema`, `StylingConfigSchema`, `StateManagementConfigSchema`, `FormsConfigSchema`, `ApiConfigSchema`, `TestingConfigSchema`, `LoggingConfigSchema`, `DevToolsConfigSchema`, `CONFIG_SCHEMA_VERSION`
- **Helpers**: `createDefaultConfig`, `normalizeConfig`, `defineConfig`, `validateConfig`
- **Security Validators**: `isSafeProjectName`, `isSafeRelativeDirectory`
- **Loader & Serializer**: `findConfigFile`, `loadConfig`, `serializeConfigFile`, `CONFIG_FILENAMES`

## Usage

```ts
import { defineConfig, validateConfig, loadConfig } from "@nextbirz/config";

const config = defineConfig({
  name: "my-app",
  architecture: "feature-based",
  database: { provider: "postgresql", orm: "prisma" },
});

const result = validateConfig(config);
console.log(result.valid); // true

const loaded = await loadConfig(process.cwd());
console.log(loaded.config.project.nextVersion);
```

## Requirements & Dependencies

- **Node.js**: `>= 20.0.0` (ESM only)
- **TypeScript**: Full `.d.ts` declarations bundled
- **Dependencies**: `zod@^4.6.6`
- **Peer Dependencies**: None

## Links

- Documentation: https://github.com/Bakeer27/NextBirz#readme
- Issues: https://github.com/Bakeer27/NextBirz/issues
- License: MIT
