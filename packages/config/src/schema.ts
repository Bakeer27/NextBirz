import { z } from "zod";

export const CONFIG_SCHEMA_VERSION = "1.0.0" as const;

/**
 * Validates a project/package name (e.g. "my-app" or "@scope/my-app")
 * while blocking path traversal (".."), backslashes, null bytes, and drive letters.
 */
export function isSafeProjectName(name: string): boolean {
  if (!name || name.includes("\0") || name.includes("\\") || name.includes("..")) {
    return false;
  }
  if (/^[a-zA-Z]:/.test(name) || name.startsWith("/") || name.endsWith("/")) {
    return false;
  }
  // Allow unscoped names ("my-app") or scoped package names ("@org/my-app")
  return /^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/i.test(name);
}

/**
 * Validates that a relative directory override stays strictly inside the project root.
 * Rejects path traversal (".."), absolute paths, drive letters, backslashes, and null bytes.
 */
export function isSafeRelativeDirectory(dirPath: string): boolean {
  if (!dirPath || dirPath.includes("\0") || dirPath.includes("\\")) {
    return false;
  }
  const trimmed = dirPath.trim();
  if (!trimmed || trimmed.startsWith("/") || /^[a-zA-Z]:/.test(trimmed)) {
    return false;
  }
  const segments = trimmed.split("/").filter(Boolean);
  if (segments.length === 0) return false;
  return segments.every(
    (seg) => seg !== "." && seg !== ".." && /^[a-zA-Z0-9._-]+$/.test(seg),
  );
}

export const PackageManagerSchema = z.enum(["npm", "pnpm", "yarn", "bun"]);
export type PackageManager = z.infer<typeof PackageManagerSchema>;

export const LanguageSchema = z.enum(["typescript", "javascript"]);
export type Language = z.infer<typeof LanguageSchema>;

export const NextVersionSchema = z.enum(["16", "15"]);
export type NextVersion = z.infer<typeof NextVersionSchema>;

export const ArchitecturePresetSchema = z.enum([
  "standard",
  "feature-based",
  "clean-architecture",
  "modular-monolith",
  "custom",
]);
export type ArchitecturePreset = z.infer<typeof ArchitecturePresetSchema>;

export const NamingConventionSchema = z.enum(["kebab-case", "camelCase", "PascalCase"]);
export type NamingConvention = z.infer<typeof NamingConventionSchema>;

export const FeatureLayerSchema = z.enum([
  "components",
  "hooks",
  "services",
  "schemas",
  "actions",
  "types",
  "repositories",
  "utils",
]);
export type FeatureLayer = z.infer<typeof FeatureLayerSchema>;

export const DatabaseProviderSchema = z.enum([
  "postgresql",
  "mysql",
  "mariadb",
  "sqlite",
  "mongodb",
  "mssql",
  "none",
]);
export type DatabaseProvider = z.infer<typeof DatabaseProviderSchema>;

export const OrmProviderSchema = z.enum([
  "prisma",
  "drizzle",
  "typeorm",
  "mongoose",
  "native",
  "none",
]);
export type OrmProvider = z.infer<typeof OrmProviderSchema>;

export const AuthProviderSchema = z.enum([
  "authjs",
  "better-auth",
  "clerk",
  "supabase-auth",
  "custom",
  "none",
]);
export type AuthProvider = z.infer<typeof AuthProviderSchema>;

export const StylingFrameworkSchema = z.enum([
  "tailwind",
  "css-modules",
  "sass",
  "styled-components",
  "emotion",
  "vanilla-extract",
]);
export type StylingFramework = z.infer<typeof StylingFrameworkSchema>;

export const ComponentLibrarySchema = z.enum([
  "shadcn",
  "radix",
  "mantine",
  "mui",
  "chakra",
  "none",
]);
export type ComponentLibrary = z.infer<typeof ComponentLibrarySchema>;

export const ClientStateSchema = z.enum([
  "zustand",
  "redux-toolkit",
  "jotai",
  "react-context",
  "none",
]);
export type ClientState = z.infer<typeof ClientStateSchema>;

export const ServerStateSchema = z.enum(["tanstack-query", "swr", "none"]);
export type ServerState = z.infer<typeof ServerStateSchema>;

export const FormLibrarySchema = z.enum(["react-hook-form", "tanstack-form", "native"]);
export type FormLibrary = z.infer<typeof FormLibrarySchema>;

export const ValidationLibrarySchema = z.enum(["zod", "valibot", "yup", "none"]);
export type ValidationLibrary = z.infer<typeof ValidationLibrarySchema>;

export const ApiParadigmSchema = z.enum([
  "route-handlers",
  "server-actions",
  "trpc",
  "rest-client",
  "graphql-client",
  "external-backend",
]);
export type ApiParadigm = z.infer<typeof ApiParadigmSchema>;

export const ApiClientSchema = z.enum(["fetch", "axios", "none"]);
export type ApiClient = z.infer<typeof ApiClientSchema>;

export const UnitTestFrameworkSchema = z.enum(["vitest", "jest", "none"]);
export type UnitTestFramework = z.infer<typeof UnitTestFrameworkSchema>;

export const E2ETestFrameworkSchema = z.enum(["playwright", "cypress", "none"]);
export type E2ETestFramework = z.infer<typeof E2ETestFrameworkSchema>;

export const LoggerProviderSchema = z.enum(["pino", "winston", "console"]);
export type LoggerProvider = z.infer<typeof LoggerProviderSchema>;

export const MonitoringProviderSchema = z.enum(["sentry", "opentelemetry"]);
export type MonitoringProvider = z.infer<typeof MonitoringProviderSchema>;

export const ProjectConfigSchema = z.object({
  name: z
    .string()
    .min(1, "Project name is required")
    .refine(
      isSafeProjectName,
      "Project name must be a valid package/folder name without path traversal",
    ),
  description: z.string().default("Generated with NextBirz"),
  packageManager: PackageManagerSchema.default("pnpm"),
  language: LanguageSchema.default("typescript"),
  nextVersion: NextVersionSchema.default("16"),
  appRouter: z.literal(true).default(true),
  rsc: z.boolean().default(true),
  srcDir: z.boolean().default(true),
  importAlias: z
    .string()
    .min(2)
    .regex(/^.+?\/\*$/, "Import alias must end with /* (e.g. @/*)")
    .default("@/*"),
  eslint: z.boolean().default(true),
  prettier: z.boolean().default(true),
});

export const ArchitectureDirectoriesSchema = z
  .record(
    z.string(),
    z.string().refine(
      isSafeRelativeDirectory,
      "Directory path must be a safe relative path inside the project root",
    ),
  )
  .default({});

export const ArchitectureConfigSchema = z.object({
  preset: ArchitecturePresetSchema.default("feature-based"),
  directories: ArchitectureDirectoriesSchema.default({}),
  namingConvention: NamingConventionSchema.default("kebab-case"),
  barrelExports: z.boolean().default(true),
  moduleBoundaries: z.boolean().default(true),
  featureLayers: z
    .array(FeatureLayerSchema)
    .default(["components", "hooks", "services", "schemas", "actions", "types"]),
});

export const DatabaseConfigSchema = z.object({
  provider: DatabaseProviderSchema.default("none"),
  orm: OrmProviderSchema.default("none"),
});

export const AuthenticationConfigSchema = z.object({
  provider: AuthProviderSchema.default("none"),
});

export const StylingConfigSchema = z.object({
  framework: StylingFrameworkSchema.default("tailwind"),
  componentLibrary: ComponentLibrarySchema.default("none"),
});

export const StateManagementConfigSchema = z.object({
  client: ClientStateSchema.default("none"),
  server: ServerStateSchema.default("none"),
});

export const FormsConfigSchema = z.object({
  library: FormLibrarySchema.default("native"),
  validation: ValidationLibrarySchema.default("zod"),
});

export const ApiConfigSchema = z.object({
  paradigms: z.array(ApiParadigmSchema).default(["route-handlers"]),
  client: ApiClientSchema.default("fetch"),
});

export const TestingConfigSchema = z.object({
  unit: UnitTestFrameworkSchema.default("vitest"),
  e2e: E2ETestFrameworkSchema.default("none"),
  reactTestingLibrary: z.boolean().default(true),
});

export const LoggingConfigSchema = z.object({
  logger: LoggerProviderSchema.default("console"),
  monitoring: z.array(MonitoringProviderSchema).default([]),
});

export const DevToolsConfigSchema = z.object({
  docker: z.boolean().default(false),
  husky: z.boolean().default(false),
  lintStaged: z.boolean().default(false),
  commitlint: z.boolean().default(false),
  githubActions: z.boolean().default(false),
  dependabot: z.boolean().default(false),
  changesets: z.boolean().default(false),
  storybook: z.boolean().default(false),
  bundleAnalyzer: z.boolean().default(false),
  envValidation: z.boolean().default(true),
  openApi: z.boolean().default(false),
  securityHeaders: z.boolean().default(true),
});

export const NextBirzConfigSchema = z.object({
  schemaVersion: z.string().default(CONFIG_SCHEMA_VERSION),
  project: ProjectConfigSchema,
  architecture: ArchitectureConfigSchema.prefault({}),
  database: DatabaseConfigSchema.prefault({}),
  authentication: AuthenticationConfigSchema.prefault({}),
  styling: StylingConfigSchema.prefault({}),
  stateManagement: StateManagementConfigSchema.prefault({}),
  forms: FormsConfigSchema.prefault({}),
  api: ApiConfigSchema.prefault({}),
  testing: TestingConfigSchema.prefault({}),
  logging: LoggingConfigSchema.prefault({}),
  devtools: DevToolsConfigSchema.prefault({}),
});

export type NextBirzConfig = z.infer<typeof NextBirzConfigSchema>;
export type NextBirzConfigInput = z.input<typeof NextBirzConfigSchema>;

/**
 * Shorthand config input accepted in user-authored nextbirz.config.ts files
 * (supports both concise flat fields and the full structured schema).
 */
export interface ShorthandNextBirzConfig {
  schemaVersion?: string;
  project?: Partial<z.input<typeof ProjectConfigSchema>>;
  name?: string;
  description?: string;
  packageManager?: PackageManager;
  language?: Language;
  nextVersion?: NextVersion;
  srcDir?: boolean;
  importAlias?: string;
  eslint?: boolean;
  prettier?: boolean;
  architecture?: ArchitecturePreset | Partial<z.input<typeof ArchitectureConfigSchema>>;
  database?: Partial<z.input<typeof DatabaseConfigSchema>>;
  authentication?: Partial<z.input<typeof AuthenticationConfigSchema>>;
  styling?: Partial<z.input<typeof StylingConfigSchema>>;
  stateManagement?: Partial<z.input<typeof StateManagementConfigSchema>>;
  forms?: Partial<z.input<typeof FormsConfigSchema>>;
  validation?: { provider?: ValidationLibrary } | ValidationLibrary;
  api?: Partial<z.input<typeof ApiConfigSchema>>;
  testing?: Partial<z.input<typeof TestingConfigSchema>>;
  logging?: Partial<z.input<typeof LoggingConfigSchema>>;
  devtools?: Partial<z.input<typeof DevToolsConfigSchema>>;
}
