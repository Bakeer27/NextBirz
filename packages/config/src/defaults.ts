import {
  CONFIG_SCHEMA_VERSION,
  NextBirzConfigSchema,
  type NextBirzConfig,
  type ShorthandNextBirzConfig,
} from "./schema.js";

export function createDefaultConfig(projectName = "my-nextbirz-app"): NextBirzConfig {
  return NextBirzConfigSchema.parse({
    schemaVersion: CONFIG_SCHEMA_VERSION,
    project: {
      name: projectName,
      description: "Next.js application generated with NextBirz",
      packageManager: "pnpm",
      language: "typescript",
      nextVersion: "16",
      appRouter: true,
      rsc: true,
      srcDir: true,
      importAlias: "@/*",
      eslint: true,
      prettier: true,
    },
    architecture: {
      preset: "feature-based",
      directories: {},
      namingConvention: "kebab-case",
      barrelExports: true,
      moduleBoundaries: true,
      featureLayers: ["components", "hooks", "services", "schemas", "actions", "types"],
    },
    database: {
      provider: "none",
      orm: "none",
    },
    authentication: {
      provider: "none",
    },
    styling: {
      framework: "tailwind",
      componentLibrary: "none",
    },
    stateManagement: {
      client: "none",
      server: "none",
    },
    forms: {
      library: "native",
      validation: "zod",
    },
    api: {
      paradigms: ["route-handlers"],
      client: "fetch",
    },
    testing: {
      unit: "vitest",
      e2e: "none",
      reactTestingLibrary: true,
    },
    logging: {
      logger: "console",
      monitoring: [],
    },
    devtools: {
      docker: false,
      husky: false,
      lintStaged: false,
      commitlint: false,
      githubActions: false,
      dependabot: false,
      changesets: false,
      storybook: false,
      bundleAnalyzer: false,
      envValidation: true,
      openApi: false,
      securityHeaders: true,
    },
  });
}

/**
 * Normalizes either a concise/shorthand config or full config into a validated NextBirzConfig.
 */
export function normalizeConfig(
  input: ShorthandNextBirzConfig,
  fallbackName = "my-nextbirz-app",
): NextBirzConfig {
  const project = {
    name: input.project?.name ?? input.name ?? fallbackName,
    description: input.project?.description ?? input.description,
    packageManager: input.project?.packageManager ?? input.packageManager,
    language: input.project?.language ?? input.language,
    nextVersion: input.project?.nextVersion ?? input.nextVersion,
    appRouter: true as const,
    rsc: input.project?.rsc,
    srcDir: input.project?.srcDir ?? input.srcDir,
    importAlias: input.project?.importAlias ?? input.importAlias,
    eslint: input.project?.eslint ?? input.eslint,
    prettier: input.project?.prettier ?? input.prettier,
  };

  const architecture =
    typeof input.architecture === "string"
      ? { preset: input.architecture }
      : (input.architecture ?? {});

  const validationFromShorthand =
    typeof input.validation === "string" ? input.validation : input.validation?.provider;

  const forms = {
    library: input.forms?.library,
    validation: input.forms?.validation ?? validationFromShorthand,
  };

  return NextBirzConfigSchema.parse({
    schemaVersion: input.schemaVersion ?? CONFIG_SCHEMA_VERSION,
    project,
    architecture,
    database: input.database ?? {},
    authentication: input.authentication ?? {},
    styling: input.styling ?? {},
    stateManagement: input.stateManagement ?? {},
    forms,
    api: input.api ?? {},
    testing: input.testing ?? {},
    logging: input.logging ?? {},
    devtools: input.devtools ?? {},
  });
}

export function defineConfig(config: ShorthandNextBirzConfig): NextBirzConfig {
  return normalizeConfig(config);
}

export interface ConfigValidationResult {
  valid: boolean;
  config?: NextBirzConfig;
  errors: Array<{ path: string; message: string }>;
}

export function validateConfig(input: unknown): ConfigValidationResult {
  try {
    const config = normalizeConfig((input ?? {}) as ShorthandNextBirzConfig);
    return { valid: true, config, errors: [] };
  } catch (err) {
    if (err && typeof err === "object" && "issues" in err && Array.isArray((err as { issues: unknown[] }).issues)) {
      const issues = (err as { issues: Array<{ path: Array<string | number>; message: string }> }).issues;
      return {
        valid: false,
        errors: issues.map((issue) => ({
          path: issue.path.join(".") || "root",
          message: issue.message,
        })),
      };
    }
    return {
      valid: false,
      errors: [{ path: "root", message: err instanceof Error ? err.message : String(err) }],
    };
  }
}
