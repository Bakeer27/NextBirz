/**
 * NextBirz project configuration (schema v1.0.0)
 * Read by NextBirz CLI generators, doctor, and config commands.
 */
const config = {
  "schemaVersion": "1.0.0",
  "project": {
    "name": "modular-monolith-example",
    "description": "Modular Monolith Next.js 16 + MongoDB + Mongoose + Clerk + tRPC + Pino",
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
    "preset": "modular-monolith",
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
    "provider": "mongodb",
    "orm": "mongoose"
  },
  "authentication": {
    "provider": "clerk"
  },
  "styling": {
    "framework": "tailwind",
    "componentLibrary": "none"
  },
  "stateManagement": {
    "client": "jotai",
    "server": "tanstack-query"
  },
  "forms": {
    "library": "tanstack-form",
    "validation": "zod"
  },
  "api": {
    "paradigms": [
      "route-handlers",
      "trpc"
    ],
    "client": "axios"
  },
  "testing": {
    "unit": "vitest",
    "e2e": "none",
    "reactTestingLibrary": true
  },
  "logging": {
    "logger": "pino",
    "monitoring": [
      "opentelemetry"
    ]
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
