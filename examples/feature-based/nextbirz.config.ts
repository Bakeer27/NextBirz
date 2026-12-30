/**
 * NextBirz project configuration (schema v1.0.0)
 * Read by NextBirz CLI generators, doctor, and config commands.
 */
const config = {
  "schemaVersion": "1.0.0",
  "project": {
    "name": "feature-based-example",
    "description": "Feature-Based Next.js 16 + Prisma 7 + Better Auth + shadcn/ui + Zustand + TanStack Query",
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
    "preset": "feature-based",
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
    "provider": "postgresql",
    "orm": "prisma"
  },
  "authentication": {
    "provider": "better-auth"
  },
  "styling": {
    "framework": "tailwind",
    "componentLibrary": "shadcn"
  },
  "stateManagement": {
    "client": "zustand",
    "server": "tanstack-query"
  },
  "forms": {
    "library": "react-hook-form",
    "validation": "zod"
  },
  "api": {
    "paradigms": [
      "route-handlers",
      "server-actions"
    ],
    "client": "fetch"
  },
  "testing": {
    "unit": "vitest",
    "e2e": "playwright",
    "reactTestingLibrary": true
  },
  "logging": {
    "logger": "console",
    "monitoring": []
  },
  "devtools": {
    "docker": true,
    "husky": false,
    "lintStaged": false,
    "commitlint": false,
    "githubActions": true,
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
