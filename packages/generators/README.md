# @nextbirz/generators

Architecture-, ORM-, validation-, auth-, and test-aware Day-2 code generators for NextBirz (`module`, `component`, `hook`, `service`, `schema`, `page`, `api`, `test`).

## Installation

```bash
npm install @nextbirz/generators
```

## Public Exports

- **Generation**: `planCodeGeneration`, `runGenerator`
- **Path & Name Safety**: `assertSafeGeneratorName`, `assertSafeRoutePath`
- **Types**: `GeneratorKind`, `GeneratorOptions`, `GeneratorResult`

## Usage

```ts
import { loadConfig } from "@nextbirz/config";
import { runGenerator } from "@nextbirz/generators";

const { config } = await loadConfig(process.cwd());
const result = runGenerator(config, process.cwd(), "module", "users", {
  dryRun: true,
});

console.log(result.flush.written);
```

## Requirements & Dependencies

- **Node.js**: `>= 20.0.0` (ESM only)
- **TypeScript**: Full `.d.ts` declarations bundled
- **Dependencies**: `@nextbirz/config`, `@nextbirz/architecture`, `@nextbirz/core`
- **Peer Dependencies**: None

## Links

- Documentation: https://github.com/Bakeer27/NextBirz#readme
- Issues: https://github.com/Bakeer27/NextBirz/issues
- License: MIT
