import type { ArchitecturePreset, FeatureLayer, NamingConvention } from "@nextbirz/config";

export interface ArchitectureDirectoryMap {
  app: string;
  components: string;
  ui: string;
  sharedComponents: string;
  hooks: string;
  lib: string;
  config: string;
  types: string;
  utils: string;
  services: string;
  schemas: string;
  actions: string;
  features: string;
  modules: string;
  domain: string;
  application: string;
  infrastructure: string;
  presentation: string;
  db: string;
  auth: string;
  store: string;
  apiClient: string;
  providers: string;
}

export interface ArchitectureDefinition {
  id: ArchitecturePreset;
  name: string;
  summary: string;
  description: string;
  bestFor: string[];
  directories: ArchitectureDirectoryMap;
  defaultFeatureLayers: FeatureLayer[];
  defaultNamingConvention: NamingConvention;
  supportsModules: boolean;
  moduleRootKey: "features" | "modules" | "domain" | "components";
  boundaries: Array<{ from: string; cannotImport: string[]; reason: string }>;
}

export const ARCHITECTURE_PRESETS: Record<ArchitecturePreset, ArchitectureDefinition> = {
  standard: {
    id: "standard",
    name: "Standard Next.js Architecture",
    summary: "Clean, familiar Next.js App Router structure with top-level shared folders.",
    description:
      "Organizes application routes inside app/ alongside flat top-level directories for components, hooks, services, schemas, lib, config, types, and utils.",
    bestFor: ["Small to medium web apps", "Rapid prototypes", "Teams familiar with default Next.js"],
    directories: {
      app: "app",
      components: "components",
      ui: "components/ui",
      sharedComponents: "components/shared",
      hooks: "hooks",
      lib: "lib",
      config: "config",
      types: "types",
      utils: "utils",
      services: "services",
      schemas: "schemas",
      actions: "actions",
      features: "features",
      modules: "modules",
      domain: "domain",
      application: "application",
      infrastructure: "infrastructure",
      presentation: "presentation",
      db: "lib/db",
      auth: "lib/auth",
      store: "lib/store",
      apiClient: "lib/api",
      providers: "components/providers",
    },
    defaultFeatureLayers: ["components", "hooks", "services", "schemas", "types"],
    defaultNamingConvention: "kebab-case",
    supportsModules: true,
    moduleRootKey: "features",
    boundaries: [],
  },
  "feature-based": {
    id: "feature-based",
    name: "Feature-Based Architecture",
    summary: "Vertical slices organized by business feature under features/ with shared primitives.",
    description:
      "Co-locates each business capability inside features/<name>/ (components, hooks, services, schemas, actions, types) with explicit barrel exports and shared UI/utilities.",
    bestFor: ["Growing SaaS products", "Multi-developer product teams", "High feature cohesion"],
    directories: {
      app: "app",
      components: "components",
      ui: "components/ui",
      sharedComponents: "components/shared",
      hooks: "hooks",
      lib: "lib",
      config: "config",
      types: "types",
      utils: "utils",
      services: "services",
      schemas: "schemas",
      actions: "actions",
      features: "features",
      modules: "features",
      domain: "features",
      application: "features",
      infrastructure: "lib",
      presentation: "components",
      db: "lib/db",
      auth: "lib/auth",
      store: "lib/store",
      apiClient: "lib/api",
      providers: "components/providers",
    },
    defaultFeatureLayers: ["components", "hooks", "services", "schemas", "actions", "types"],
    defaultNamingConvention: "kebab-case",
    supportsModules: true,
    moduleRootKey: "features",
    boundaries: [
      {
        from: "features/*",
        cannotImport: ["app/*"],
        reason: "Features must remain decoupled from Next.js route pages.",
      },
      {
        from: "components/*",
        cannotImport: ["features/*"],
        reason: "Shared components should not depend on feature-specific modules.",
      },
    ],
  },
  "clean-architecture": {
    id: "clean-architecture",
    name: "Clean Architecture",
    summary: "Strict separation into domain, application, infrastructure, and presentation layers.",
    description:
      "Enforces inward-pointing dependencies: pure domain entities and repository interfaces sit at the core, application use-cases orchestrate workflows, infrastructure implements adapters (ORM/HTTP/auth), and presentation/app deliver UI.",
    bestFor: ["Enterprise applications", "Complex domain logic", "High testability requirements"],
    directories: {
      app: "app",
      components: "presentation/components",
      ui: "presentation/components/ui",
      sharedComponents: "presentation/components/shared",
      hooks: "presentation/hooks",
      lib: "infrastructure/lib",
      config: "shared/config",
      types: "shared/types",
      utils: "shared/utils",
      services: "application/services",
      schemas: "application/schemas",
      actions: "presentation/actions",
      features: "application/use-cases",
      modules: "domain/entities",
      domain: "domain",
      application: "application",
      infrastructure: "infrastructure",
      presentation: "presentation",
      db: "infrastructure/database",
      auth: "infrastructure/auth",
      store: "presentation/store",
      apiClient: "infrastructure/http",
      providers: "presentation/providers",
    },
    defaultFeatureLayers: ["types", "schemas", "services", "repositories", "components", "hooks"],
    defaultNamingConvention: "kebab-case",
    supportsModules: true,
    moduleRootKey: "domain",
    boundaries: [
      {
        from: "domain/*",
        cannotImport: ["application/*", "infrastructure/*", "presentation/*", "app/*"],
        reason: "Domain layer must stay framework-agnostic and dependency-free.",
      },
      {
        from: "application/*",
        cannotImport: ["infrastructure/*", "presentation/*", "app/*"],
        reason: "Application layer depends only on domain abstractions.",
      },
    ],
  },
  "modular-monolith": {
    id: "modular-monolith",
    name: "Modular Monolith Architecture",
    summary: "Self-contained bounded-context modules with strict public APIs and shared kernel.",
    description:
      "Splits the codebase into independent modules/<context>/ domains containing their own domain, application, infrastructure, and presentation sub-layers, communicating only through exported module facades.",
    bestFor: ["Large multi-team codebases", "Domain-Driven Design", "Future microservice extraction"],
    directories: {
      app: "app",
      components: "shared/components",
      ui: "shared/components/ui",
      sharedComponents: "shared/components/common",
      hooks: "shared/hooks",
      lib: "shared/lib",
      config: "shared/config",
      types: "shared/types",
      utils: "shared/utils",
      services: "shared/services",
      schemas: "shared/schemas",
      actions: "shared/actions",
      features: "modules",
      modules: "modules",
      domain: "modules",
      application: "modules",
      infrastructure: "shared/lib",
      presentation: "shared/components",
      db: "shared/lib/db",
      auth: "shared/lib/auth",
      store: "shared/lib/store",
      apiClient: "shared/lib/api",
      providers: "shared/components/providers",
    },
    defaultFeatureLayers: ["components", "hooks", "services", "schemas", "actions", "types", "repositories"],
    defaultNamingConvention: "kebab-case",
    supportsModules: true,
    moduleRootKey: "modules",
    boundaries: [
      {
        from: "modules/*/*",
        cannotImport: ["modules/*/internal/*"],
        reason: "Cross-module access must go through each module's public index barrel.",
      },
      {
        from: "shared/*",
        cannotImport: ["modules/*"],
        reason: "Shared kernel cannot depend on individual bounded-context modules.",
      },
    ],
  },
  custom: {
    id: "custom",
    name: "Custom Architecture",
    summary: "Fully customizable folder topology driven by nextbirz.config.ts.",
    description:
      "Starts from sensible defaults and overrides any directory path, naming convention, barrel export setting, and layer layout via configuration.",
    bestFor: ["Existing organization standards", "Bespoke project layouts"],
    directories: {
      app: "app",
      components: "components",
      ui: "components/ui",
      sharedComponents: "components/shared",
      hooks: "hooks",
      lib: "lib",
      config: "config",
      types: "types",
      utils: "utils",
      services: "services",
      schemas: "schemas",
      actions: "actions",
      features: "features",
      modules: "modules",
      domain: "domain",
      application: "application",
      infrastructure: "infrastructure",
      presentation: "presentation",
      db: "lib/db",
      auth: "lib/auth",
      store: "lib/store",
      apiClient: "lib/api",
      providers: "components/providers",
    },
    defaultFeatureLayers: ["components", "hooks", "services", "schemas", "actions", "types"],
    defaultNamingConvention: "kebab-case",
    supportsModules: true,
    moduleRootKey: "features",
    boundaries: [],
  },
};

export function getArchitecturePreset(preset: ArchitecturePreset): ArchitectureDefinition {
  return ARCHITECTURE_PRESETS[preset];
}

export function listArchitecturePresets(): ArchitectureDefinition[] {
  return Object.values(ARCHITECTURE_PRESETS);
}
