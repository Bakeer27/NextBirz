import type {
  AuthProvider,
  ComponentLibrary,
  DatabaseProvider,
  NextBirzConfig,
  OrmProvider,
  StylingFramework,
} from "@nextbirz/config";
import { INTEGRATION_REGISTRY, type IntegrationMetadata } from "./registry.js";

export type IssueSeverity = "error" | "warning" | "info";

export interface CompatibilityIssue {
  code: string;
  severity: IssueSeverity;
  message: string;
  suggestion?: string;
}

export interface CompatibilityReport {
  valid: boolean;
  errors: CompatibilityIssue[];
  warnings: CompatibilityIssue[];
  info: CompatibilityIssue[];
  resolvedIntegrations: IntegrationMetadata[];
}

export function getCompatibleOrms(database: DatabaseProvider): OrmProvider[] {
  if (database === "none") {
    return ["none"];
  }
  const result: OrmProvider[] = [];
  const candidates: OrmProvider[] = ["prisma", "drizzle", "typeorm", "mongoose", "native"];
  for (const orm of candidates) {
    const meta = INTEGRATION_REGISTRY[`orm:${orm}`];
    if (meta?.supportedDatabases?.includes(database)) {
      result.push(orm);
    }
  }
  result.push("none");
  return result;
}

export function getCompatibleComponentLibraries(styling: StylingFramework): ComponentLibrary[] {
  if (styling === "tailwind") {
    return ["shadcn", "radix", "mantine", "mui", "chakra", "none"];
  }
  // shadcn/ui requires Tailwind CSS; other libraries work with CSS Modules, Sass, Emotion, etc.
  return ["radix", "mantine", "mui", "chakra", "none"];
}

export function getCompatibleAuthProviders(
  database: DatabaseProvider,
  _orm: OrmProvider,
): AuthProvider[] {
  if (database === "none") {
    return ["clerk", "supabase-auth", "authjs", "custom", "none"];
  }
  return ["better-auth", "authjs", "clerk", "supabase-auth", "custom", "none"];
}

export function resolveSelectedIntegrations(config: NextBirzConfig): IntegrationMetadata[] {
  const ids: string[] = [];

  if (config.database.provider !== "none") ids.push(`db:${config.database.provider}`);
  if (config.database.orm !== "none") ids.push(`orm:${config.database.orm}`);
  if (config.authentication.provider !== "none") ids.push(`auth:${config.authentication.provider}`);
  ids.push(`styling:${config.styling.framework}`);
  if (config.styling.componentLibrary !== "none") ids.push(`ui:${config.styling.componentLibrary}`);
  if (config.stateManagement.client !== "none") ids.push(`state:${config.stateManagement.client}`);
  if (config.stateManagement.server !== "none") ids.push(`server-state:${config.stateManagement.server}`);
  if (config.forms.library !== "native") ids.push(`form:${config.forms.library}`);
  if (config.forms.validation !== "none") ids.push(`validation:${config.forms.validation}`);
  if (config.api.paradigms.includes("trpc")) ids.push("api:trpc");
  if (config.api.paradigms.includes("graphql-client")) ids.push("api:graphql-client");
  if (config.api.client === "axios") ids.push("api-client:axios");
  if (config.testing.unit !== "none") ids.push(`testing:${config.testing.unit}`);
  if (config.testing.e2e !== "none") ids.push(`testing:${config.testing.e2e}`);
  if (config.testing.reactTestingLibrary && config.testing.unit !== "none") ids.push("testing:rtl");
  if (config.logging.logger !== "console") ids.push(`logging:${config.logging.logger}`);
  for (const mon of config.logging.monitoring) {
    ids.push(`monitoring:${mon}`);
  }

  return ids
    .map((id) => INTEGRATION_REGISTRY[id])
    .filter((meta): meta is IntegrationMetadata => Boolean(meta));
}

export function validateCompatibility(config: NextBirzConfig): CompatibilityReport {
  const errors: CompatibilityIssue[] = [];
  const warnings: CompatibilityIssue[] = [];
  const info: CompatibilityIssue[] = [];

  const { database, authentication, styling, api, forms, testing, project, devtools } = config;

  // 1. Database & ORM validation
  if (database.provider === "none" && database.orm !== "none") {
    errors.push({
      code: "ORM_WITHOUT_DATABASE",
      severity: "error",
      message: `ORM "${database.orm}" cannot be configured when database provider is "none".`,
      suggestion: `Select a compatible database provider or set database.orm to "none".`,
    });
  }

  if (database.provider !== "none" && database.orm !== "none") {
    const ormMeta = INTEGRATION_REGISTRY[`orm:${database.orm}`];
    if (ormMeta?.supportedDatabases && !ormMeta.supportedDatabases.includes(database.provider)) {
      errors.push({
        code: "INCOMPATIBLE_ORM_DATABASE",
        severity: "error",
        message: `ORM "${database.orm}" does not support database provider "${database.provider}".`,
        suggestion: `Supported databases for ${database.orm}: ${ormMeta.supportedDatabases.join(", ")}. Compatible ORMs for ${database.provider}: ${getCompatibleOrms(database.provider).join(", ")}.`,
      });
    }
  }

  if (database.provider === "mongodb" && database.orm === "prisma") {
    warnings.push({
      code: "PRISMA_MONGODB_VERSION",
      severity: "warning",
      message:
        "Prisma 7 focuses on SQL driver adapters; for MongoDB NextBirz configures Prisma v6 compatibility mode (or consider Mongoose).",
      suggestion: "Use Mongoose for native MongoDB modeling or keep Prisma v6 compatibility.",
    });
  }

  // 2. Styling & UI Component Library validation
  if (styling.componentLibrary === "shadcn" && styling.framework !== "tailwind") {
    errors.push({
      code: "SHADCN_REQUIRES_TAILWIND",
      severity: "error",
      message: `shadcn/ui requires Tailwind CSS as the styling framework (selected: "${styling.framework}").`,
      suggestion: `Switch styling.framework to "tailwind" or choose a non-Tailwind component library (${getCompatibleComponentLibraries(styling.framework).join(", ")}).`,
    });
  }

  if (
    (styling.framework === "styled-components" || styling.framework === "emotion") &&
    project.rsc
  ) {
    warnings.push({
      code: "CSS_IN_JS_RSC_NOTICE",
      severity: "warning",
      message: `${styling.framework} requires client boundaries ("use client") in React Server Components; NextBirz will scaffold an SSR style registry.`,
    });
  }

  if (styling.framework === "vanilla-extract" && project.language === "javascript") {
    warnings.push({
      code: "VANILLA_EXTRACT_TS_RECOMMENDED",
      severity: "warning",
      message: "Vanilla Extract works best with TypeScript for type-safe style contracts.",
    });
  }

  // 3. Authentication validation
  if (authentication.provider === "better-auth" && database.provider === "none") {
    errors.push({
      code: "BETTER_AUTH_REQUIRES_DATABASE",
      severity: "error",
      message: "Better Auth requires a database (SQLite, PostgreSQL, MySQL, MariaDB, or MongoDB) for user/session persistence.",
      suggestion: "Select SQLite/PostgreSQL/MySQL/MongoDB or choose Clerk/Auth.js/Custom auth.",
    });
  }

  if (
    authentication.provider === "better-auth" &&
    database.provider === "mssql"
  ) {
    warnings.push({
      code: "BETTER_AUTH_MSSQL_ADAPTER",
      severity: "warning",
      message: "Better Auth works best with PostgreSQL, MySQL, SQLite, or MongoDB via Prisma/Drizzle adapters.",
    });
  }

  if (
    authentication.provider === "supabase-auth" &&
    database.provider !== "none" &&
    database.provider !== "postgresql"
  ) {
    warnings.push({
      code: "SUPABASE_AUTH_NON_POSTGRES",
      severity: "warning",
      message: `Supabase Auth is paired with "${database.provider}". It can run standalone for auth, though Supabase natively pairs with PostgreSQL.`,
    });
  }

  // 4. API & Validation compatibility
  if (api.paradigms.includes("trpc")) {
    if (project.language === "javascript") {
      errors.push({
        code: "TRPC_REQUIRES_TYPESCRIPT",
        severity: "error",
        message: "tRPC relies on TypeScript inference for end-to-end type safety and requires TypeScript.",
        suggestion: "Enable TypeScript or remove 'trpc' from api.paradigms.",
      });
    }
    if (forms.validation !== "zod") {
      warnings.push({
        code: "TRPC_ADDS_ZOD",
        severity: "warning",
        message: "tRPC uses Zod for procedure input validation; Zod will be included automatically.",
      });
    }
  }

  // 5. Forms & Validation compatibility
  if (forms.library === "react-hook-form" && forms.validation !== "none") {
    info.push({
      code: "RHF_RESOLVER_INCLUDED",
      severity: "info",
      message: `@hookform/resolvers will be configured for ${forms.validation} schema validation.`,
    });
  }

  // 6. Testing compatibility
  if (testing.reactTestingLibrary && testing.unit === "none") {
    warnings.push({
      code: "RTL_WITHOUT_UNIT_RUNNER",
      severity: "warning",
      message: "React Testing Library is enabled but no unit test runner (Vitest or Jest) is selected; RTL will be skipped.",
    });
  }

  // 7. DevTools dependencies
  if (devtools.lintStaged && !devtools.husky) {
    warnings.push({
      code: "LINT_STAGED_WITHOUT_HUSKY",
      severity: "warning",
      message: "lint-staged is typically triggered via Husky pre-commit hooks; consider enabling Husky.",
    });
  }

  if (devtools.commitlint && !devtools.husky) {
    warnings.push({
      code: "COMMITLINT_WITHOUT_HUSKY",
      severity: "warning",
      message: "Commitlint is typically enforced via Husky commit-msg hooks; consider enabling Husky.",
    });
  }

  // 8. Next.js 16 vs 15 conventions notice
  if (project.nextVersion === "16") {
    info.push({
      code: "NEXT16_CONVENTIONS",
      severity: "info",
      message: "Next.js 16 active: using proxy.ts (Node.js runtime) instead of middleware.ts and ESLint 9 flat config (`eslint .`).",
    });
  } else {
    info.push({
      code: "NEXT15_CONVENTIONS",
      severity: "info",
      message: "Next.js 15 maintenance LTS active: using middleware.ts convention.",
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    info,
    resolvedIntegrations: resolveSelectedIntegrations(config),
  };
}
