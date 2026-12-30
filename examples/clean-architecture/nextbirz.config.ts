/**
 * NextBirz project configuration (schema v1.0.0)
 * Read by NextBirz CLI generators, doctor, and config commands.
 */
const config = {
  "schemaVersion": "1.0.0",
  "project": {
    "name": "clean-architecture-example",
    "description": "Clean Architecture Next.js 16 + SQLite + Drizzle ORM + Auth.js + CSS Modules",
    "packageManager": "pnpm",
    "language": "typescript",
    "nextVersion": "16",
    "appRouter": true,
    "rsc": true,
    "srcDir": true,
    "importAlias": "@/*",
    "eslint": true,
    "prettier": true
  },
  "architecture": {
    "preset": "clean-architecture",
    "directories": {},
    "namingConvention": "kebab-case",
    "barrelExports": true,
    "moduleBoundaries": true,
    "featureLayers": [
      "components",
      "hooks",
      "services",
      "schemas",
      "actions",
      "types"
    ]
  },
  "database": {
    "provider": "sqlite",
    "orm": "drizzle"
  },
  "authentication": {
    "provider": "authjs"
  },
  "styling": {
    "framework": "css-modules",
    "componentLibrary": "radix"
  },
  "stateManagement": {
    "client": "redux-toolkit",
    "server": "none"
  },
  "forms": {
    "library": "native",
    "validation": "zod"
  },
  "api": {
    "paradigms": [
      "route-handlers"
    ],
    "client": "fetch"
  },
  "testing": {
    "unit": "vitest",
    "e2e": "none",
    "reactTestingLibrary": true
  },
  "logging": {
    "logger": "console",
    "monitoring": []
  },
  "devtools": {
    "docker": false,
    "husky": false,
    "lintStaged": false,
    "commitlint": false,
    "githubActions": false,
    "dependabot": false,
    "changesets": false,
    "storybook": false,
    "bundleAnalyzer": false,
    "envValidation": true,
    "openApi": false,
    "securityHeaders": true
  }
} as const;

export type NextBirzProjectConfig = typeof config;
export default config;
