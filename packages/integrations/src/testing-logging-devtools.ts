import type { NextBirzConfig } from "@nextbirz/config";
import type { ResolvedPaths } from "@nextbirz/architecture";
import { createEmptyContribution, type IntegrationContribution } from "./types.js";

export function contributeTestingLoggingDevtools(
  config: NextBirzConfig,
  resolved: ResolvedPaths,
): IntegrationContribution {
  const out = createEmptyContribution();
  const isTs = config.project.language === "typescript";
  const ext = resolved.ext;
  const jsxExt = resolved.jsxExt;

  // === Unit Testing ===
  if (config.testing.unit === "vitest") {
    out.devDependencies["vitest"] = "^4.1.12";
    out.devDependencies["@vitejs/plugin-react"] = "^4.3.4";
    out.devDependencies["jsdom"] = "^26.0.0";
    out.devDependencies["vite-tsconfig-paths"] = "^5.1.4";

    if (config.testing.reactTestingLibrary) {
      out.devDependencies["@testing-library/react"] = "^16.2.0";
      out.devDependencies["@testing-library/dom"] = "^10.4.0";
      out.devDependencies["@testing-library/jest-dom"] = "^6.6.3";
      out.devDependencies["@testing-library/user-event"] = "^14.6.1";
    }

    out.scripts["test"] = "vitest run";
    out.scripts["test:watch"] = "vitest";

    out.files[`vitest.config.${isTs ? "mts" : "mjs"}`] = `import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.${ext}"],
    exclude: ["node_modules", "e2e", "cypress"],
  },
});
`;

    out.files[`vitest.setup.${ext}`] = config.testing.reactTestingLibrary
      ? `import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

afterEach(() => {
  cleanup();
});
`
      : `// Vitest global setup\n`;

    out.files[`__tests__/home.test.${jsxExt}`] = config.testing.reactTestingLibrary
      ? `import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import HomePage from "${resolved.aliasPrefix}${resolved.importDirs.app}/page";

describe("HomePage", () => {
  it("renders the project heading", () => {
    render(<HomePage />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("${config.project.name}");
  });
});
`
      : `import { describe, expect, it } from "vitest";

describe("smoke", () => {
  it("runs unit tests", () => {
    expect(1 + 1).toBe(2);
  });
});
`;
  } else if (config.testing.unit === "jest") {
    out.devDependencies["jest"] = "^29.7.0";
    out.devDependencies["jest-environment-jsdom"] = "^29.7.0";
    if (isTs) out.devDependencies["@types/jest"] = "^29.5.14";

    if (config.testing.reactTestingLibrary) {
      out.devDependencies["@testing-library/react"] = "^16.2.0";
      out.devDependencies["@testing-library/dom"] = "^10.4.0";
      out.devDependencies["@testing-library/jest-dom"] = "^6.6.3";
    }

    out.scripts["test"] = "jest";
    out.scripts["test:watch"] = "jest --watch";

    out.files["jest.config.mjs"] = `import nextJest from "next/jest.js";

const createJestConfig = nextJest({ dir: "./" });

const config = {
  coverageProvider: "v8",
  testEnvironment: "jsdom",
  setupFilesAfterEnv: ["<rootDir>/jest.setup.${ext}"],
  testPathIgnorePatterns: ["<rootDir>/e2e/", "<rootDir>/cypress/"],
};

export default createJestConfig(config);
`;

    out.files[`jest.setup.${ext}`] = config.testing.reactTestingLibrary
      ? `import "@testing-library/jest-dom";\n`
      : `// Jest global setup\n`;

    out.files[`__tests__/smoke.test.${ext}`] = `describe("smoke", () => {
  it("passes baseline assertion", () => {
    expect(true).toBe(true);
  });
});
`;
  }

  // === E2E Testing ===
  if (config.testing.e2e === "playwright") {
    out.devDependencies["@playwright/test"] = "^1.51.1";
    out.scripts["test:e2e"] = "playwright test";
    out.files[`playwright.config.${ext}`] = `import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  use: {
    baseURL: "http://127.0.0.1:3000",
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "${config.project.packageManager === "npm" ? "npm run dev" : `${config.project.packageManager} dev`}",
    url: "http://127.0.0.1:3000",
    reuseExistingServer: !process.env.CI,
  },
});
`;
    out.files[`e2e/home.spec.${ext}`] = `import { test, expect } from "@playwright/test";

test("home page renders project title", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("${config.project.name}");
});
`;
  } else if (config.testing.e2e === "cypress") {
    out.devDependencies["cypress"] = "^14.2.0";
    out.scripts["test:e2e"] = "cypress run";
    out.scripts["test:e2e:open"] = "cypress open";
    out.files[`cypress.config.${ext}`] = `import { defineConfig } from "cypress";

export default defineConfig({
  e2e: {
    baseUrl: "http://localhost:3000",
    supportFile: false,
  },
});
`;
    out.files[`cypress/e2e/home.cy.${ext}`] = `describe("Home Page", () => {
  it("loads successfully", () => {
    cy.visit("/");
    cy.get("h1").should("contain", "${config.project.name}");
  });
});
`;
  }

  // === Logging ===
  const libDir = resolved.dirs.lib;
  if (config.logging.logger === "pino") {
    out.dependencies["pino"] = "^9.6.0";
    out.serverExternalPackages.push("pino");
    out.envVars.push({ key: "LOG_LEVEL", value: "info" });
    out.files[`${libDir}/logger.${ext}`] = `import pino from "pino";

export const logger = pino({
  level: process.env.LOG_LEVEL ?? "info",
});
`;
  } else if (config.logging.logger === "winston") {
    out.dependencies["winston"] = "^3.17.0";
    out.serverExternalPackages.push("winston");
    out.envVars.push({ key: "LOG_LEVEL", value: "info" });
    out.files[`${libDir}/logger.${ext}`] = `import { createLogger, format, transports } from "winston";

export const logger = createLogger({
  level: process.env.LOG_LEVEL ?? "info",
  format: format.combine(format.timestamp(), format.json()),
  transports: [new transports.Console()],
});
`;
  } else {
    out.files[`${libDir}/logger.${ext}`] = isTs
      ? `export const logger = {
  info: (message: string, meta?: Record<string, unknown>) => console.info(message, meta ?? ""),
  warn: (message: string, meta?: Record<string, unknown>) => console.warn(message, meta ?? ""),
  error: (message: string, meta?: Record<string, unknown>) => console.error(message, meta ?? ""),
};
`
      : `export const logger = {
  info: (message, meta) => console.info(message, meta ?? ""),
  warn: (message, meta) => console.warn(message, meta ?? ""),
  error: (message, meta) => console.error(message, meta ?? ""),
};
`;
  }

  // === Monitoring ===
  const hasSentry = config.logging.monitoring.includes("sentry");
  const hasOtel = config.logging.monitoring.includes("opentelemetry");

  if (hasSentry) {
    out.dependencies["@sentry/nextjs"] = "^9.6.0";
    out.envVars.push({
      key: "NEXT_PUBLIC_SENTRY_DSN",
      value: "",
      comment: "Sentry DSN for error monitoring",
    });
    out.files[`sentry.server.config.${ext}`] = `import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: 0.1,
});
`;
  }

  if (hasOtel) {
    out.dependencies["@opentelemetry/api"] = "^1.9.0";
    out.dependencies["@vercel/otel"] = "^1.12.0";
    out.envVars.push({
      key: "OTEL_EXPORTER_OTLP_ENDPOINT",
      value: "http://localhost:4318",
      comment: "OpenTelemetry collector endpoint",
    });
  }

  if (hasSentry || hasOtel) {
    const instrTarget = resolved.srcRoot ? `${resolved.srcRoot}/instrumentation.${ext}` : `instrumentation.${ext}`;
    const bodyLines: string[] = [];
    if (hasOtel) {
      bodyLines.push(`  const { registerOTel } = await import("@vercel/otel");`);
      bodyLines.push(`  registerOTel({ serviceName: "${config.project.name}" });`);
    }
    if (hasSentry) {
      bodyLines.push(`  if (process.env.NEXT_RUNTIME === "nodejs") {`);
      bodyLines.push(`    await import("../sentry.server.config");`);
      bodyLines.push(`  }`);
    }
    out.files[instrTarget] = `export async function register() {\n${bodyLines.join("\n")}\n}\n`;
  }

  // === Developer Tools ===
  const dt = config.devtools;

  if (dt.docker) {
    out.files["Dockerfile"] = `FROM node:22-alpine AS base
WORKDIR /app

FROM base AS deps
COPY package.json *lock* ./
RUN corepack enable && npm install

FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM base AS runner
ENV NODE_ENV=production
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json
EXPOSE 3000
CMD ["npm", "run", "start"]
`;
    out.files[".dockerignore"] = `node_modules\n.next\n.git\n.env*\n`;

    let dbService = "";
    if (config.database.provider === "postgresql") {
      dbService = `
  db:
    image: postgres:17-alpine
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: nextbirz_db
    ports:
      - "5432:5432"
`;
    } else if (config.database.provider === "mysql" || config.database.provider === "mariadb") {
      dbService = `
  db:
    image: ${config.database.provider === "mariadb" ? "mariadb:11" : "mysql:8.4"}
    environment:
      MYSQL_ROOT_PASSWORD: root
      MYSQL_DATABASE: nextbirz_db
    ports:
      - "3306:3306"
`;
    } else if (config.database.provider === "mongodb") {
      dbService = `
  db:
    image: mongo:8
    ports:
      - "27017:27017"
`;
    }

    out.files["docker-compose.yml"] = `services:
  app:
    build: .
    ports:
      - "3000:3000"
    env_file:
      - .env.local
${dbService}`;
  }

  if (dt.husky) {
    out.devDependencies["husky"] = "^9.1.7";
    out.scripts["prepare"] = "husky";
    out.files[".husky/pre-commit"] = dt.lintStaged
      ? `npx lint-staged\n`
      : `npm run lint\n`;
    if (dt.commitlint) {
      out.files[".husky/commit-msg"] = `npx --no -- commitlint --edit "$1"\n`;
    }
  }

  if (dt.lintStaged) {
    out.devDependencies["lint-staged"] = "^15.5.0";
    out.files[".lintstagedrc.json"] = JSON.stringify(
      {
        "*.{ts,tsx,js,jsx,mjs}": ["eslint --fix"],
        "*.{json,md,css,scss}": ["prettier --write"],
      },
      null,
      2,
    ) + "\n";
  }

  if (dt.commitlint) {
    out.devDependencies["@commitlint/cli"] = "^19.8.0";
    out.devDependencies["@commitlint/config-conventional"] = "^19.8.0";
    out.files["commitlint.config.mjs"] = `export default {\n  extends: ["@commitlint/config-conventional"],\n};\n`;
  }

  if (dt.githubActions) {
    const pm = config.project.packageManager;
    const installStep =
      pm === "pnpm"
        ? `      - uses: pnpm/action-setup@v4\n      - run: pnpm install --frozen-lockfile`
        : pm === "yarn"
          ? `      - run: yarn install --frozen-lockfile`
          : pm === "bun"
            ? `      - uses: oven-sh/setup-bun@v2\n      - run: bun install`
            : `      - run: npm ci`;
    const runPrefix = pm === "npm" ? "npm run" : pm;

    out.files[".github/workflows/ci.yml"] = `name: CI

on:
  push:
    branches: [main]
  pull_request:

jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
${installStep}
${config.project.eslint ? `      - run: ${runPrefix} lint\n` : ""}${isTs ? `      - run: ${runPrefix} typecheck\n` : ""}${config.testing.unit !== "none" ? `      - run: ${runPrefix} test\n` : ""}      - run: ${runPrefix} build
`;
  }

  if (dt.dependabot) {
    out.files[".github/dependabot.yml"] = `version: 2
updates:
  - package-ecosystem: "npm"
    directory: "/"
    schedule:
      interval: "weekly"
`;
  }

  if (dt.changesets) {
    out.devDependencies["@changesets/cli"] = "^2.28.1";
    out.files[".changeset/config.json"] = JSON.stringify(
      {
        $schema: "https://unpkg.com/@changesets/config@3.1.1/schema.json",
        changelog: "@changesets/cli/changelog",
        commit: false,
        access: "restricted",
        baseBranch: "main",
      },
      null,
      2,
    ) + "\n";
  }

  if (dt.storybook) {
    out.devDependencies["storybook"] = "^8.6.7";
    out.devDependencies["@storybook/nextjs"] = "^8.6.7";
    out.scripts["storybook"] = "storybook dev -p 6006";
    out.scripts["build-storybook"] = "storybook build";
    out.files[".storybook/main.ts"] = `import type { StorybookConfig } from "@storybook/nextjs";

const config: StorybookConfig = {
  stories: ["../${resolved.srcRoot ? `${resolved.srcRoot}/` : ""}**/*.stories.@(ts|tsx|js|jsx)"],
  framework: {
    name: "@storybook/nextjs",
    options: {},
  },
};

export default config;
`;
  }

  if (dt.bundleAnalyzer) {
    out.devDependencies["@next/bundle-analyzer"] = "^16.0.0";
    out.bundleAnalyzer = true;
    out.scripts["analyze"] = "ANALYZE=true next build";
  }

  if (dt.openApi) {
    out.files[`${resolved.dirs.app}/api/openapi/route.${ext}`] = `import { NextResponse } from "next/server";

const openApiSpec = {
  openapi: "3.1.0",
  info: {
    title: "${config.project.name} API",
    version: "1.0.0",
    description: "${config.project.description}",
  },
  paths: {
    "/api/health": {
      get: {
        summary: "Health Check",
        responses: {
          "200": {
            description: "Service is healthy",
          },
        },
      },
    },
  },
};

export async function GET() {
  return NextResponse.json(openApiSpec);
}
`;
  }

  return out;
}
