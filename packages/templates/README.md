# @nextbirz/templates

Composable Next.js 16 and 15 templates for configuration files, security headers (including dev/prod-aware CSP), layouts, welcome pages, Light/Dark theme toggles, SVG brand assets, and environment validation.

## Installation

```bash
npm install @nextbirz/templates
```

## Public Exports

- **Config Files**: `renderNextConfig`, `renderTsConfig`, `renderEslintConfig`, `renderPrettierConfig`, `renderGitignore`
- **App & Docs Templates**: `renderRootLayout`, `renderHomePage`, `renderThemeToggle`, `renderNextBirzLogoSvg`, `renderEnvValidation`, `renderProjectReadme`

## Usage

```ts
import { createDefaultConfig } from "@nextbirz/config";
import { renderNextConfig } from "@nextbirz/templates";

const config = createDefaultConfig("my-app");
const nextConfigSource = renderNextConfig(config, {
  serverExternalPackages: [],
  styledComponents: false,
  vanillaExtract: false,
  bundleAnalyzer: false,
  securityHeaders: true,
});
```

## Requirements & Dependencies

- **Node.js**: `>= 20.0.0` (ESM only)
- **TypeScript**: Full `.d.ts` declarations bundled
- **Dependencies**: `@nextbirz/config`, `@nextbirz/architecture`
- **Peer Dependencies**: None

## Links

- Documentation: https://github.com/Bakeer27/NextBirz#readme
- Issues: https://github.com/Bakeer27/NextBirz/issues
- License: MIT
