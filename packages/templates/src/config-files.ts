import type { NextBirzConfig } from "@nextbirz/config";
import type { ResolvedPaths } from "@nextbirz/architecture";

export interface NextConfigOptions {
  serverExternalPackages: string[];
  styledComponents: boolean;
  vanillaExtract: boolean;
  bundleAnalyzer: boolean;
  securityHeaders: boolean;
}

export function renderNextConfig(config: NextBirzConfig, options: NextConfigOptions): string {
  const isTs = config.project.language === "typescript";
  const imports: string[] = [];
  const wrappers: string[] = [];

  if (isTs) {
    imports.push(`import type { NextConfig } from "next";`);
  }
  if (options.vanillaExtract) {
    imports.push(`import { createVanillaExtractPlugin } from "@vanilla-extract/next-plugin";`);
    wrappers.push("withVanillaExtract");
  }
  if (options.bundleAnalyzer) {
    imports.push(`import createBundleAnalyzer from "@next/bundle-analyzer";`);
    wrappers.push("withBundleAnalyzer");
  }

  const setupLines: string[] = [];
  if (options.vanillaExtract) {
    setupLines.push(`const withVanillaExtract = createVanillaExtractPlugin();`);
  }
  if (options.bundleAnalyzer) {
    setupLines.push(
      `const withBundleAnalyzer = createBundleAnalyzer({ enabled: process.env.ANALYZE === "true" });`,
    );
  }

  const configFields: string[] = [`  reactStrictMode: true,`];

  if (options.serverExternalPackages.length > 0) {
    const unique = [...new Set(options.serverExternalPackages)];
    configFields.push(`  serverExternalPackages: ${JSON.stringify(unique)},`);
  }

  if (options.styledComponents) {
    configFields.push(`  compiler: {\n    styledComponents: true,\n  },`);
  }

  if (options.securityHeaders) {
    // Allow Clerk domains when Clerk is enabled; include 'unsafe-eval' ONLY in development
    // (React 19 / Next.js dev mode requires eval() for debugging callstacks, never in production).
    const isClerk = config.authentication.provider === "clerk";
    const clerkHosts = isClerk ? " https://*.clerk.accounts.dev https://*.clerk.com" : "";
    const connectSrc = isClerk
      ? "connect-src 'self' https://*.clerk.accounts.dev https://*.clerk.com"
      : "connect-src 'self'";

    configFields.push(`  async headers() {
    const isDev = process.env.NODE_ENV !== "production";
    const csp = [
      "default-src 'self'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
      "object-src 'none'",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data:",
      "style-src 'self' 'unsafe-inline'",
      \`script-src 'self' 'unsafe-inline'\${isDev ? " 'unsafe-eval'" : ""}${clerkHosts}\`,
      "${connectSrc}",
    ].join("; ");

    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-DNS-Prefetch-Control", value: "on" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },`);
  }

  let exportExpr = "nextConfig";
  for (const wrapper of wrappers) {
    exportExpr = `${wrapper}(${exportExpr})`;
  }

  const header = isTs ? "" : `/** @type {import("next").NextConfig} */\n`;
  const decl = isTs ? "const nextConfig: NextConfig = {" : "const nextConfig = {";

  return [
    imports.join("\n"),
    setupLines.join("\n"),
    `${header}${decl}\n${configFields.join("\n")}\n};`,
    `export default ${exportExpr};`,
  ]
    .filter(Boolean)
    .join("\n\n") + "\n";
}

export function renderTsConfig(config: NextBirzConfig, resolved: ResolvedPaths): string {
  const aliasTarget = resolved.srcRoot ? `./${resolved.srcRoot}/*` : "./*";
  if (config.project.language === "javascript") {
    return (
      JSON.stringify(
        {
          compilerOptions: {
            baseUrl: ".",
            paths: {
              [config.project.importAlias]: [aliasTarget],
            },
          },
        },
        null,
        2,
      ) + "\n"
    );
  }

  const compilerOptions: Record<string, unknown> = {
    target: "ES2022",
    lib: ["dom", "dom.iterable", "esnext"],
    allowJs: true,
    skipLibCheck: true,
    strict: true,
    noEmit: true,
    esModuleInterop: true,
    module: "esnext",
    moduleResolution: "bundler",
    resolveJsonModule: true,
    isolatedModules: true,
    jsx: config.project.nextVersion === "16" ? "react-jsx" : "preserve",
    incremental: true,
    plugins: [{ name: "next" }],
    paths: {
      [config.project.importAlias]: [aliasTarget],
    },
  };

  if (config.database.orm === "typeorm") {
    compilerOptions.experimentalDecorators = true;
    compilerOptions.emitDecoratorMetadata = true;
  }

  return (
    JSON.stringify(
      {
        compilerOptions,
        include: [
          "next-env.d.ts",
          "**/*.ts",
          "**/*.tsx",
          ".next/types/**/*.ts",
          ...(config.project.nextVersion === "16" ? [".next/dev/types/**/*.ts"] : []),
        ],
        exclude: ["node_modules"],
      },
      null,
      2,
    ) + "\n"
  );
}

export function renderEslintConfig(config: NextBirzConfig): string {
  const isTs = config.project.language === "typescript";
  const tsBlock = isTs
    ? `  {
    files: ["**/*.ts", "**/*.tsx"],
    rules: {
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
    },
  },\n`
    : "";

  return `import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

const eslintConfig = defineConfig([
  ...nextVitals,
${tsBlock}  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "coverage/**",
  ]),
]);

export default eslintConfig;
`;
}

export function renderPrettierConfig(): string {
  return (
    JSON.stringify(
      {
        semi: true,
        singleQuote: false,
        tabWidth: 2,
        trailingComma: "all",
        printWidth: 100,
      },
      null,
      2,
    ) + "\n"
  );
}

export function renderGitignore(config: NextBirzConfig): string {
  const extra: string[] = [];
  if (config.database.provider === "sqlite") {
    extra.push("*.db", "*.db-journal", "dev.db");
  }
  if (config.testing.e2e === "playwright") {
    extra.push("playwright-report/", "test-results/");
  }
  if (config.testing.e2e === "cypress") {
    extra.push("cypress/videos/", "cypress/screenshots/");
  }
  if (config.database.orm === "prisma") {
    extra.push("src/generated/prisma/", "generated/prisma/");
  }

  return `# dependencies
/node_modules
/.pnp
.pnp.*

# next.js
/.next/
/out/

# production
/build
coverage/

# misc
.DS_Store
*.pem

# debug
npm-debug.log*
yarn-debug.log*
pnpm-debug.log*

# env files (keep all local and environment-specific secrets out of git)
.env
.env.*
!.env.example

# typescript
*.tsbuildinfo
next-env.d.ts
${extra.length > 0 ? "\n# project integrations\n" + extra.join("\n") + "\n" : ""}`;
}
