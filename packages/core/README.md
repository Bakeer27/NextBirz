# @nextbirz/core

> Core project orchestration engine, path-safe virtual filesystem, and project doctor for NextBirz.

## Installation

```bash
npm install @nextbirz/core
```

## Usage

```ts
import { defineConfig } from "@nextbirz/config";
import { planProjectGeneration, generateProject, runProjectDoctor } from "@nextbirz/core";

const config = defineConfig({
  name: "my-app",
  architecture: "feature-based",
  database: { provider: "postgresql", orm: "prisma" },
});

const plan = planProjectGeneration(config);
console.log(plan.vfs.listFiles());
```

## Documentation

https://github.com/Bakeer27/NextBirz#readme

## License

MIT
