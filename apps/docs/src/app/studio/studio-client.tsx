"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type {
  ApiClient,
  ApiParadigm,
  ArchitecturePreset,
  AuthProvider,
  ClientState,
  ComponentLibrary,
  DatabaseProvider,
  E2ETestFramework,
  FormLibrary,
  Language,
  LoggerProvider,
  MonitoringProvider,
  NextBirzConfig,
  NextVersion,
  OrmProvider,
  PackageManager,
  ServerState,
  StylingFramework,
  UnitTestFramework,
  ValidationLibrary,
} from "@nextbirz/config";
import { DocsThemeToggle } from "../theme-toggle";
import { StudioSelect } from "./studio-select";
import styles from "./studio.module.css";

interface PreviewFile {
  path: string;
  content: string;
  size: number;
}

interface CompatibilityIssue {
  code: string;
  severity: "error" | "warning" | "info";
  message: string;
  suggestion?: string;
}

interface PreviewResponse {
  ok: boolean;
  config: NextBirzConfig;
  compatibility: {
    valid: boolean;
    errors: CompatibilityIssue[];
    warnings: CompatibilityIssue[];
    info: CompatibilityIssue[];
    resolvedIntegrations: Array<{ id: string; name: string }>;
  };
  files: PreviewFile[];
  postInstallNotes: string[];
  localMode: boolean;
  baseDir?: string;
}

interface GenerateSuccess {
  targetDir: string;
  written: string[];
  skipped: string[];
  postInstallNotes: string[];
  nextSteps: string[];
}

interface StudioClientProps {
  initialConfig: NextBirzConfig;
  initialPreview: PreviewResponse;
}

const ARCH_PRESETS: Array<{ id: ArchitecturePreset; name: string; summary: string }> = [
  { id: "feature-based", name: "Feature-Based", summary: "Vertical slices under features/" },
  { id: "standard", name: "Standard Next.js", summary: "Flat App Router folders" },
  { id: "clean-architecture", name: "Clean Architecture", summary: "Domain / Application / Infra" },
  { id: "modular-monolith", name: "Modular Monolith", summary: "Bounded-context modules/" },
  { id: "custom", name: "Custom", summary: "Configurable directory map" },
];

const STARTER_RECIPES: Array<{
  id: string;
  name: string;
  desc: string;
  patch: (base: NextBirzConfig) => NextBirzConfig;
}> = [
  {
    id: "minimal",
    name: "Minimal Next.js 16",
    desc: "Tailwind v4 + Vitest",
    patch: (base) => ({
      ...base,
      architecture: { ...base.architecture, preset: "standard" },
      database: { provider: "none", orm: "none" },
      authentication: { provider: "none" },
      styling: { framework: "tailwind", componentLibrary: "none" },
      stateManagement: { client: "none", server: "none" },
      api: { paradigms: ["route-handlers"], client: "fetch" },
      testing: { unit: "vitest", e2e: "none", reactTestingLibrary: true },
    }),
  },
  {
    id: "saas",
    name: "SaaS Starter",
    desc: "Postgres + Prisma + Better Auth + shadcn",
    patch: (base) => ({
      ...base,
      architecture: { ...base.architecture, preset: "feature-based" },
      database: { provider: "postgresql", orm: "prisma" },
      authentication: { provider: "better-auth" },
      styling: { framework: "tailwind", componentLibrary: "shadcn" },
      stateManagement: { client: "zustand", server: "tanstack-query" },
      forms: { library: "react-hook-form", validation: "zod" },
      api: { paradigms: ["route-handlers", "server-actions"], client: "fetch" },
      testing: { unit: "vitest", e2e: "playwright", reactTestingLibrary: true },
      devtools: { ...base.devtools, docker: true, githubActions: true, securityHeaders: true, envValidation: true },
    }),
  },
  {
    id: "clean",
    name: "Clean Enterprise",
    desc: "Clean Arch + SQLite + Drizzle + Auth.js",
    patch: (base) => ({
      ...base,
      architecture: { ...base.architecture, preset: "clean-architecture" },
      database: { provider: "sqlite", orm: "drizzle" },
      authentication: { provider: "authjs" },
      styling: { framework: "tailwind", componentLibrary: "none" },
      stateManagement: { client: "redux-toolkit", server: "tanstack-query" },
      forms: { library: "react-hook-form", validation: "zod" },
      api: { paradigms: ["route-handlers", "server-actions"], client: "fetch" },
      testing: { unit: "vitest", e2e: "playwright", reactTestingLibrary: true },
    }),
  },
  {
    id: "monolith",
    name: "Modular Monolith",
    desc: "MongoDB + Mongoose + Clerk + tRPC",
    patch: (base) => ({
      ...base,
      architecture: { ...base.architecture, preset: "modular-monolith" },
      database: { provider: "mongodb", orm: "mongoose" },
      authentication: { provider: "clerk" },
      styling: { framework: "tailwind", componentLibrary: "shadcn" },
      stateManagement: { client: "jotai", server: "tanstack-query" },
      forms: { library: "tanstack-form", validation: "zod" },
      api: { paradigms: ["route-handlers", "trpc"], client: "axios" },
      logging: { logger: "pino", monitoring: ["opentelemetry"] },
      testing: { unit: "vitest", e2e: "none", reactTestingLibrary: true },
    }),
  },
];

const API_PARADIGMS: Array<{ id: ApiParadigm; label: string }> = [
  { id: "route-handlers", label: "Route Handlers" },
  { id: "server-actions", label: "Server Actions" },
  { id: "trpc", label: "tRPC v11" },
  { id: "rest-client", label: "REST Client" },
  { id: "graphql-client", label: "GraphQL" },
  { id: "external-backend", label: "External API" },
];

const DEVTOOL_ITEMS: Array<{ key: keyof NextBirzConfig["devtools"]; label: string }> = [
  { key: "securityHeaders", label: "Security Headers + CSP" },
  { key: "envValidation", label: "Env Validation" },
  { key: "docker", label: "Docker & Compose" },
  { key: "githubActions", label: "GitHub Actions CI" },
  { key: "husky", label: "Husky" },
  { key: "lintStaged", label: "lint-staged" },
  { key: "commitlint", label: "Commitlint" },
  { key: "dependabot", label: "Dependabot" },
  { key: "changesets", label: "Changesets" },
  { key: "storybook", label: "Storybook" },
  { key: "bundleAnalyzer", label: "Bundle Analyzer" },
  { key: "openApi", label: "OpenAPI Route" },
];

export function StudioClient({ initialConfig, initialPreview }: StudioClientProps) {
  const [config, setConfig] = useState<NextBirzConfig>(initialConfig);
  const [preview, setPreview] = useState<PreviewResponse>(initialPreview);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<string>(
    initialPreview.files[0]?.path ?? "package.json",
  );
  const [fileQuery, setFileQuery] = useState("");
  const [copiedCode, setCopiedCode] = useState(false);
  const [wrapCode, setWrapCode] = useState(false);
  const [copiedCli, setCopiedCli] = useState(false);

  // Local generation state
  const [generating, setGenerating] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [conflicts, setConflicts] = useState<{ targetDir: string; files: string[] } | null>(null);
  const [generateSuccess, setGenerateSuccess] = useState<GenerateSuccess | null>(null);

  // Debounced live preview sync against @nextbirz/core
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoadingPreview(true);
      setPreviewError(null);
      try {
        const res = await fetch("/api/studio/preview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(config),
          signal: controller.signal,
        });
        const data = (await res.json()) as PreviewResponse & { error?: string };
        if (!res.ok) {
          setPreviewError(data.error ?? "Failed to compute live preview.");
          return;
        }
        setPreview(data);
        setSelectedFile((prev) =>
          data.files.some((f) => f.path === prev)
            ? prev
            : (data.files[0]?.path ?? "package.json"),
        );
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setPreviewError("Could not reach preview API.");
      } finally {
        setLoadingPreview(false);
      }
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [config]);

  const filteredFiles = useMemo(() => {
    const q = fileQuery.trim().toLowerCase();
    if (!q) return preview.files;
    return preview.files.filter((f) => f.path.toLowerCase().includes(q));
  }, [preview.files, fileQuery]);

  const activeFile = useMemo(
    () => preview.files.find((f) => f.path === selectedFile) ?? preview.files[0],
    [preview.files, selectedFile],
  );

  const handleGenerateLocal = useCallback(
    async (overwrite = false) => {
      setGenerating(true);
      setGenerateError(null);
      setGenerateSuccess(null);
      if (!overwrite) setConflicts(null);

      try {
        const res = await fetch("/api/studio/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            config,
            folderName: config.project.name,
            overwrite,
          }),
        });
        const data = (await res.json()) as {
          error?: string;
          conflicts?: string[];
          targetDir?: string;
          written?: string[];
          skipped?: string[];
          postInstallNotes?: string[];
          nextSteps?: string[];
        };

        if (res.status === 409 && data.conflicts && data.targetDir) {
          setConflicts({ targetDir: data.targetDir, files: data.conflicts });
          return;
        }

        if (!res.ok) {
          setGenerateError(data.error ?? "Failed to generate project.");
          return;
        }

        setConflicts(null);
        setGenerateSuccess({
          targetDir: data.targetDir ?? config.project.name,
          written: data.written ?? [],
          skipped: data.skipped ?? [],
          postInstallNotes: data.postInstallNotes ?? [],
          nextSteps: data.nextSteps ?? [],
        });
      } catch {
        setGenerateError("Network error while generating project.");
      } finally {
        setGenerating(false);
      }
    },
    [config],
  );

  const handleDownloadZip = useCallback(async () => {
    setDownloading(true);
    setGenerateError(null);
    try {
      const res = await fetch("/api/studio/download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        setGenerateError(err.error ?? "Failed to create .zip archive.");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const safeName = config.project.name.replace(/^@[^/]+\//, "");
      link.href = url;
      link.download = `${safeName}.zip`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  }, [config]);

  const cliCommand = `npx create-nextbirz@latest ${config.project.name} --preset ${config.architecture.preset}`;

  return (
    <div className={styles.shell}>
      <header className={styles.topbar}>
        <div className={styles.topbarInner}>
          <a href="/" className={styles.brandGroup}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.svg" alt="NextBirz logo" width={30} height={30} style={{ borderRadius: 8 }} />
            <div>
              <strong style={{ fontSize: "0.95rem", display: "block", lineHeight: 1.1 }}>
                NextBirz Studio
              </strong>
              <span style={{ fontSize: "0.72rem", color: "var(--muted)" }}>
                Visual Next.js Architecture Builder
              </span>
            </div>
          </a>

          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <span className={styles.modePill}>
              <span className={preview.localMode ? styles.dotGreen : styles.dotBlue} />
              {preview.localMode ? "Local Mode (Direct Folder Write)" : "Web Studio (ZIP Export)"}
            </span>
            <a
              href="/docs"
              style={{ fontSize: "0.82rem", color: "var(--muted)", textDecoration: "none", fontWeight: 600 }}
            >
              Docs
            </a>
            <DocsThemeToggle />
          </div>
        </div>
      </header>

      <div className={styles.workspace}>
        {/* LEFT COLUMN: Visual Configurator */}
        <div className={styles.leftCol}>
          {/* 0. Starter Recipes */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <div>
                <h2 className={styles.cardTitle}>Starter Recipes</h2>
                <p className={styles.cardSubtitle}>Start from a curated stack or customize every option below</p>
              </div>
            </div>
            <div className={styles.recipeGrid}>
              {STARTER_RECIPES.map((recipe) => (
                <button
                  key={recipe.id}
                  type="button"
                  className={styles.recipeBtn}
                  onClick={() => {
                    setConflicts(null);
                    setGenerateSuccess(null);
                    setConfig((prev) => recipe.patch(prev));
                  }}
                >
                  <span className={styles.recipeName}>{recipe.name}</span>
                  <span className={styles.recipeDesc}>{recipe.desc}</span>
                </button>
              ))}
            </div>
          </section>

          {/* 1. Project Settings */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>1. Project Configuration</h2>
              <span className={styles.cardSubtitle}>Next.js App Router</span>
            </div>
            <div className={styles.formGrid}>
              <label className={styles.field}>
                <span className={styles.label}>Project Name</span>
                <input
                  className={styles.input}
                  value={config.project.name}
                  onChange={(e) =>
                    setConfig((c) => ({ ...c, project: { ...c.project, name: e.target.value } }))
                  }
                  placeholder="my-nextbirz-app"
                />
              </label>

              <StudioSelect<PackageManager>
                label="Package Manager"
                value={config.project.packageManager}
                options={[
                  { value: "pnpm", label: "pnpm", hint: "Fast & disk-efficient" },
                  { value: "npm", label: "npm", hint: "Default Node.js" },
                  { value: "yarn", label: "yarn" },
                  { value: "bun", label: "bun", hint: "All-in-one runtime" },
                ]}
                onChange={(packageManager) =>
                  setConfig((c) => ({
                    ...c,
                    project: { ...c.project, packageManager },
                  }))
                }
              />

              <label className={`${styles.field} ${styles.fieldFull}`}>
                <span className={styles.label}>Description</span>
                <input
                  className={styles.input}
                  value={config.project.description}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      project: { ...c.project, description: e.target.value },
                    }))
                  }
                />
              </label>

              <StudioSelect<Language>
                label="Language"
                value={config.project.language}
                options={[
                  { value: "typescript", label: "TypeScript", hint: "Strict mode" },
                  { value: "javascript", label: "JavaScript" },
                ]}
                onChange={(language) =>
                  setConfig((c) => ({
                    ...c,
                    project: { ...c.project, language },
                  }))
                }
              />

              <StudioSelect<NextVersion>
                label="Next.js Release"
                value={config.project.nextVersion}
                options={[
                  { value: "16", label: "Next.js 16", hint: "16.5.3 · proxy.ts" },
                  { value: "15", label: "Next.js 15", hint: "15.5.31 · middleware.ts" },
                ]}
                onChange={(nextVersion) =>
                  setConfig((c) => ({
                    ...c,
                    project: { ...c.project, nextVersion },
                  }))
                }
              />

              <label className={styles.field}>
                <span className={styles.label}>Import Alias</span>
                <input
                  className={styles.input}
                  value={config.project.importAlias}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      project: { ...c.project, importAlias: e.target.value },
                    }))
                  }
                />
              </label>

              <div className={styles.field} style={{ justifyContent: "flex-end" }}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.9rem", paddingTop: "0.4rem" }}>
                  <label className={styles.checkboxLabel}>
                    <input
                      type="checkbox"
                      checked={config.project.srcDir}
                      onChange={(e) =>
                        setConfig((c) => ({
                          ...c,
                          project: { ...c.project, srcDir: e.target.checked },
                        }))
                      }
                    />
                    src/ dir
                  </label>
                  <label className={styles.checkboxLabel}>
                    <input
                      type="checkbox"
                      checked={config.project.eslint}
                      onChange={(e) =>
                        setConfig((c) => ({
                          ...c,
                          project: { ...c.project, eslint: e.target.checked },
                        }))
                      }
                    />
                    ESLint
                  </label>
                  <label className={styles.checkboxLabel}>
                    <input
                      type="checkbox"
                      checked={config.project.prettier}
                      onChange={(e) =>
                        setConfig((c) => ({
                          ...c,
                          project: { ...c.project, prettier: e.target.checked },
                        }))
                      }
                    />
                    Prettier
                  </label>
                </div>
              </div>
            </div>
          </section>

          {/* 2. Architecture Preset */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>2. Architecture Preset</h2>
              <span className={styles.cardSubtitle}>Config-driven folder topology</span>
            </div>
            <div className={styles.presetGrid}>
              {ARCH_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={`${styles.presetCard} ${
                    config.architecture.preset === preset.id ? styles.presetCardActive : ""
                  }`}
                  onClick={() =>
                    setConfig((c) => ({
                      ...c,
                      architecture: { ...c.architecture, preset: preset.id },
                    }))
                  }
                >
                  <span className={styles.recipeName}>{preset.name}</span>
                  <span className={styles.recipeDesc}>{preset.summary}</span>
                </button>
              ))}
            </div>
          </section>

          {/* 3. Database, ORM & Auth */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>3. Database, ORM &amp; Authentication</h2>
              <span className={styles.cardSubtitle}>Validated live by compatibility engine</span>
            </div>
            <div className={styles.formGrid}>
              <StudioSelect<DatabaseProvider>
                label="Database"
                value={config.database.provider}
                options={[
                  { value: "none", label: "No Database" },
                  { value: "postgresql", label: "PostgreSQL", hint: "Relational SQL" },
                  { value: "mysql", label: "MySQL", hint: "Relational SQL" },
                  { value: "mariadb", label: "MariaDB", hint: "Relational SQL" },
                  { value: "sqlite", label: "SQLite", hint: "Embedded local SQL" },
                  { value: "mongodb", label: "MongoDB", hint: "Document NoSQL" },
                  { value: "mssql", label: "Microsoft SQL Server", hint: "Enterprise SQL" },
                ]}
                onChange={(provider) =>
                  setConfig((c) => ({
                    ...c,
                    database: {
                      provider,
                      orm:
                        provider === "none"
                          ? "none"
                          : c.database.orm === "none"
                            ? "prisma"
                            : c.database.orm,
                    },
                  }))
                }
              />

              <StudioSelect<OrmProvider>
                label="ORM / Driver"
                value={config.database.orm}
                options={[
                  { value: "none", label: "None" },
                  { value: "prisma", label: "Prisma ORM", hint: "v7 · prisma.config.ts" },
                  { value: "drizzle", label: "Drizzle ORM", hint: "Type-safe SQL" },
                  { value: "typeorm", label: "TypeORM", hint: "Data Mapper / Active Record" },
                  { value: "mongoose", label: "Mongoose", hint: "MongoDB ODM" },
                  { value: "native", label: "Native Driver", hint: "Direct client" },
                ]}
                onChange={(orm) =>
                  setConfig((c) => ({
                    ...c,
                    database: { ...c.database, orm },
                  }))
                }
              />

              <StudioSelect<AuthProvider>
                label="Authentication Provider"
                value={config.authentication.provider}
                fullWidth
                options={[
                  { value: "none", label: "No Authentication" },
                  {
                    value: "better-auth",
                    label: "Better Auth",
                    hint: "Database-backed · Rate limited",
                  },
                  { value: "authjs", label: "Auth.js / NextAuth v5", hint: "OAuth & sessions" },
                  { value: "clerk", label: "Clerk", hint: "Managed UI & organizations" },
                  { value: "supabase-auth", label: "Supabase Auth", hint: "SSR cookie sessions" },
                  {
                    value: "custom",
                    label: "Custom JWT Sessions",
                    hint: "HTTP-only signed cookies",
                  },
                ]}
                onChange={(provider) =>
                  setConfig((c) => ({
                    ...c,
                    authentication: { provider },
                  }))
                }
              />
            </div>
          </section>

          {/* 4. Styling, UI & State */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>4. Styling, UI &amp; State Management</h2>
            </div>
            <div className={styles.formGrid}>
              <StudioSelect<StylingFramework>
                label="Styling Framework"
                value={config.styling.framework}
                options={[
                  { value: "tailwind", label: "Tailwind CSS v4", hint: "@tailwindcss/postcss" },
                  { value: "css-modules", label: "CSS Modules", hint: "Scoped native CSS" },
                  { value: "sass", label: "Sass / SCSS" },
                  { value: "styled-components", label: "Styled Components", hint: "CSS-in-JS" },
                  { value: "emotion", label: "Emotion", hint: "CSS-in-JS" },
                  { value: "vanilla-extract", label: "Vanilla Extract", hint: "Zero-runtime TS CSS" },
                ]}
                onChange={(framework) =>
                  setConfig((c) => ({
                    ...c,
                    styling: { ...c.styling, framework },
                  }))
                }
              />

              <StudioSelect<ComponentLibrary>
                label="UI Component Library"
                value={config.styling.componentLibrary}
                options={[
                  { value: "none", label: "None" },
                  { value: "shadcn", label: "shadcn/ui", hint: "Tailwind v4 + Radix" },
                  { value: "radix", label: "Radix UI Themes", hint: "Accessible primitives" },
                  { value: "mantine", label: "Mantine", hint: "Full React UI suite" },
                  { value: "mui", label: "Material UI (MUI)", hint: "Material Design" },
                  { value: "chakra", label: "Chakra UI", hint: "Composable primitives" },
                ]}
                onChange={(componentLibrary) =>
                  setConfig((c) => ({
                    ...c,
                    styling: { ...c.styling, componentLibrary },
                  }))
                }
              />

              <StudioSelect<ClientState>
                label="Client State"
                value={config.stateManagement.client}
                options={[
                  { value: "none", label: "None" },
                  { value: "zustand", label: "Zustand", hint: "Minimal store" },
                  { value: "redux-toolkit", label: "Redux Toolkit", hint: "Structured slices" },
                  { value: "jotai", label: "Jotai", hint: "Atomic state" },
                  { value: "react-context", label: "React Context", hint: "Built-in provider" },
                ]}
                onChange={(client) =>
                  setConfig((c) => ({
                    ...c,
                    stateManagement: { ...c.stateManagement, client },
                  }))
                }
              />

              <StudioSelect<ServerState>
                label="Server State"
                value={config.stateManagement.server}
                options={[
                  { value: "none", label: "None" },
                  { value: "tanstack-query", label: "TanStack Query", hint: "Caching & mutations" },
                  { value: "swr", label: "SWR", hint: "Lightweight revalidation" },
                ]}
                onChange={(server) =>
                  setConfig((c) => ({
                    ...c,
                    stateManagement: { ...c.stateManagement, server },
                  }))
                }
              />
            </div>
          </section>

          {/* 5. Forms, API, Testing & DevTools */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>5. Forms, API, Testing &amp; DevTools</h2>
            </div>
            <div className={styles.formGrid}>
              <StudioSelect<FormLibrary>
                label="Form Handling"
                value={config.forms.library}
                options={[
                  { value: "native", label: "Native React Forms", hint: "Zero dependency" },
                  { value: "react-hook-form", label: "React Hook Form", hint: "Performant hooks" },
                  { value: "tanstack-form", label: "TanStack Form", hint: "Type-safe headless" },
                ]}
                onChange={(library) =>
                  setConfig((c) => ({
                    ...c,
                    forms: { ...c.forms, library },
                  }))
                }
              />

              <StudioSelect<ValidationLibrary>
                label="Validation Library"
                value={config.forms.validation}
                options={[
                  { value: "zod", label: "Zod", hint: "TypeScript-first schemas" },
                  { value: "valibot", label: "Valibot", hint: "Modular & tiny" },
                  { value: "yup", label: "Yup", hint: "Object schema builder" },
                  { value: "none", label: "None" },
                ]}
                onChange={(validation) =>
                  setConfig((c) => ({
                    ...c,
                    forms: { ...c.forms, validation },
                  }))
                }
              />

              <div className={`${styles.field} ${styles.fieldFull}`}>
                <span className={styles.label}>API Paradigms</span>
                <div className={styles.chipRow}>
                  {API_PARADIGMS.map((item) => {
                    const active = config.api.paradigms.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`${styles.chip} ${active ? styles.chipActive : ""}`}
                        onClick={() =>
                          setConfig((c) => ({
                            ...c,
                            api: {
                              ...c.api,
                              paradigms: active
                                ? c.api.paradigms.filter((p) => p !== item.id)
                                : [...c.api.paradigms, item.id],
                            },
                          }))
                        }
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <StudioSelect<ApiClient>
                label="HTTP Client"
                value={config.api.client}
                options={[
                  { value: "fetch", label: "Native Fetch", hint: "Typed wrapper" },
                  { value: "axios", label: "Axios", hint: "Interceptors & retries" },
                  { value: "none", label: "None" },
                ]}
                onChange={(client) =>
                  setConfig((c) => ({
                    ...c,
                    api: { ...c.api, client },
                  }))
                }
              />

              <StudioSelect<LoggerProvider>
                label="Logger"
                value={config.logging.logger}
                options={[
                  { value: "console", label: "Console", hint: "Built-in structured" },
                  { value: "pino", label: "Pino", hint: "Low-overhead JSON" },
                  { value: "winston", label: "Winston", hint: "Multi-transport" },
                ]}
                onChange={(logger) =>
                  setConfig((c) => ({
                    ...c,
                    logging: { ...c.logging, logger },
                  }))
                }
              />

              <StudioSelect<UnitTestFramework>
                label="Unit Testing"
                value={config.testing.unit}
                options={[
                  { value: "vitest", label: "Vitest", hint: "Fast ESM runner" },
                  { value: "jest", label: "Jest", hint: "Classic test suite" },
                  { value: "none", label: "None" },
                ]}
                onChange={(unit) =>
                  setConfig((c) => ({
                    ...c,
                    testing: { ...c.testing, unit },
                  }))
                }
              />

              <StudioSelect<E2ETestFramework>
                label="E2E Testing"
                value={config.testing.e2e}
                options={[
                  { value: "none", label: "None" },
                  { value: "playwright", label: "Playwright", hint: "Cross-browser E2E" },
                  { value: "cypress", label: "Cypress", hint: "Interactive runner" },
                ]}
                onChange={(e2e) =>
                  setConfig((c) => ({
                    ...c,
                    testing: { ...c.testing, e2e },
                  }))
                }
              />

              <div className={`${styles.field} ${styles.fieldFull}`}>
                <span className={styles.label}>Monitoring &amp; Developer Tools</span>
                <div className={styles.chipRow}>
                  {(["sentry", "opentelemetry"] as MonitoringProvider[]).map((mon) => {
                    const active = config.logging.monitoring.includes(mon);
                    return (
                      <button
                        key={mon}
                        type="button"
                        className={`${styles.chip} ${active ? styles.chipActive : ""}`}
                        onClick={() =>
                          setConfig((c) => ({
                            ...c,
                            logging: {
                              ...c.logging,
                              monitoring: active
                                ? c.logging.monitoring.filter((m) => m !== mon)
                                : [...c.logging.monitoring, mon],
                            },
                          }))
                        }
                      >
                        {mon === "sentry" ? "Sentry" : "OpenTelemetry"}
                      </button>
                    );
                  })}
                  {DEVTOOL_ITEMS.map((item) => {
                    const active = config.devtools[item.key];
                    return (
                      <button
                        key={item.key}
                        type="button"
                        className={`${styles.chip} ${active ? styles.chipActive : ""}`}
                        onClick={() =>
                          setConfig((c) => ({
                            ...c,
                            devtools: { ...c.devtools, [item.key]: !active },
                          }))
                        }
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: Live Compatibility, Actions & File Preview */}
        <aside className={styles.rightCol}>
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <div>
                <h2 className={styles.cardTitle}>Generate Project</h2>
                <p className={styles.cardSubtitle}>
                  {loadingPreview
                    ? "Validating stack..."
                    : `${preview.files.length} files · ${preview.compatibility.resolvedIntegrations.length} integrations`}
                </p>
              </div>
            </div>

            {previewError && <div className={styles.statusError}>{previewError}</div>}

            {!previewError && preview.compatibility.valid && (
              <div className={styles.statusOk}>
                <strong>Stack verified:</strong> All selected technologies are compatible.
                {preview.localMode && preview.baseDir && (
                  <div style={{ marginTop: "0.35rem", color: "var(--muted)", fontSize: "0.76rem" }}>
                    Target folder:{" "}
                    <code>
                      {preview.baseDir}
                      {"/"}
                      {config.project.name}
                    </code>
                  </div>
                )}
              </div>
            )}

            {!previewError && !preview.compatibility.valid && (
              <div className={styles.statusError}>
                <strong>Incompatible combination:</strong>
                <ul style={{ marginTop: "0.4rem", paddingLeft: "1.1rem" }}>
                  {preview.compatibility.errors.map((err) => (
                    <li key={err.code}>
                      {err.message}
                      {err.suggestion ? ` (${err.suggestion})` : ""}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {preview.compatibility.warnings.length > 0 && (
              <div className={styles.statusWarn}>
                {preview.compatibility.warnings.map((w) => (
                  <div key={w.code}>! {w.message}</div>
                ))}
              </div>
            )}

            <div className={styles.actionRow}>
              {preview.localMode ? (
                <button
                  type="button"
                  className={styles.primaryBtn}
                  disabled={!preview.compatibility.valid || Boolean(previewError) || generating}
                  onClick={() => handleGenerateLocal(false)}
                >
                  {generating ? "Generating..." : "Generate Project to Folder"}
                </button>
              ) : (
                <button
                  type="button"
                  className={styles.primaryBtn}
                  disabled={!preview.compatibility.valid || Boolean(previewError) || downloading}
                  onClick={handleDownloadZip}
                >
                  {downloading ? "Building .zip..." : `Download ${config.project.name}.zip`}
                </button>
              )}

              {preview.localMode && (
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  disabled={!preview.compatibility.valid || Boolean(previewError) || downloading}
                  onClick={handleDownloadZip}
                >
                  {downloading ? "Zipping..." : "Download .zip"}
                </button>
              )}

              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={async () => {
                  await navigator.clipboard.writeText(cliCommand);
                  setCopiedCli(true);
                  setTimeout(() => setCopiedCli(false), 1800);
                }}
              >
                {copiedCli ? "Copied CLI!" : "Copy CLI"}
              </button>
            </div>

            {!preview.localMode && (
              <p style={{ marginTop: "0.65rem", fontSize: "0.74rem", color: "var(--muted)" }}>
                Tip: Run <code>nextbirz ui</code> in your terminal to enable direct local folder generation.
              </p>
            )}

            {conflicts && (
              <div className={styles.statusWarn} style={{ marginTop: "0.85rem" }}>
                <strong>
                  {conflicts.files.length} existing file(s) detected in <code>{conflicts.targetDir}</code>:
                </strong>
                <div style={{ marginTop: "0.3rem", fontSize: "0.74rem" }}>
                  {conflicts.files.slice(0, 6).join(", ")}
                  {conflicts.files.length > 6 ? " ..." : ""}
                </div>
                <div className={styles.actionRow}>
                  <button
                    type="button"
                    className={styles.primaryBtn}
                    onClick={() => handleGenerateLocal(true)}
                  >
                    Confirm Overwrite
                  </button>
                  <button
                    type="button"
                    className={styles.secondaryBtn}
                    onClick={() => setConflicts(null)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {generateError && (
              <div className={styles.statusError} style={{ marginTop: "0.75rem" }}>
                {generateError}
              </div>
            )}

            {generateSuccess && (
              <div className={styles.statusOk} style={{ marginTop: "0.85rem" }}>
                <strong>
                  Generated {generateSuccess.written.length} files!
                </strong>
                <pre style={{ marginTop: "0.6rem", padding: "0.75rem", fontSize: "0.74rem" }}>
                  {generateSuccess.nextSteps.join("\n")}
                </pre>
              </div>
            )}
          </section>

          {/* Live File Tree & Code Viewer */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <div>
                <h2 className={styles.cardTitle}>Live File Preview</h2>
                <p className={styles.cardSubtitle}>Inspect exact generated files before creating</p>
              </div>
              <input
                className={styles.input}
                style={{ width: 170, padding: "0.35rem 0.6rem", fontSize: "0.76rem" }}
                placeholder="Filter files..."
                value={fileQuery}
                onChange={(e) => setFileQuery(e.target.value)}
              />
            </div>

            {preview.files.length > 0 ? (
              <div className={styles.previewSplit}>
                <div className={styles.fileList}>
                  {filteredFiles.map((file) => (
                    <button
                      key={file.path}
                      type="button"
                      title={file.path}
                      className={`${styles.fileBtn} ${
                        activeFile?.path === file.path ? styles.fileBtnActive : ""
                      }`}
                      onClick={() => setSelectedFile(file.path)}
                    >
                      {file.path}
                    </button>
                  ))}
                </div>
                <div className={styles.codePane}>
                  <div className={styles.codeBar}>
                    <span className={styles.codePath} title={activeFile?.path ?? ""}>
                      {activeFile?.path ?? ""}
                    </span>
                    {activeFile && (
                      <div className={styles.codeActions}>
                        <button
                          type="button"
                          className={`${styles.codeBarBtn} ${wrapCode ? styles.codeBarBtnActive : ""}`}
                          onClick={() => setWrapCode((prev) => !prev)}
                          title="Toggle line wrapping"
                        >
                          {wrapCode ? "Wrapped" : "Wrap"}
                        </button>
                        <button
                          type="button"
                          className={styles.codeBarBtn}
                          onClick={async () => {
                            await navigator.clipboard.writeText(activeFile.content);
                            setCopiedCode(true);
                            setTimeout(() => setCopiedCode(false), 1500);
                          }}
                        >
                          {copiedCode ? "Copied" : "Copy"}
                        </button>
                      </div>
                    )}
                  </div>
                  <pre
                    className={`${styles.codeScroll} ${wrapCode ? styles.codeScrollWrap : ""}`}
                  >
                    <code>{activeFile?.content ?? ""}</code>
                  </pre>
                </div>
              </div>
            ) : (
              <p style={{ fontSize: "0.82rem", color: "var(--muted)" }}>
                Resolve compatibility errors above to preview generated files.
              </p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
