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

              <label className={styles.field}>
                <span className={styles.label}>Package Manager</span>
                <select
                  className={styles.select}
                  value={config.project.packageManager}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      project: { ...c.project, packageManager: e.target.value as PackageManager },
                    }))
                  }
                >
                  <option value="pnpm">pnpm</option>
                  <option value="npm">npm</option>
                  <option value="yarn">yarn</option>
                  <option value="bun">bun</option>
                </select>
              </label>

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

              <label className={styles.field}>
                <span className={styles.label}>Language</span>
                <select
                  className={styles.select}
                  value={config.project.language}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      project: { ...c.project, language: e.target.value as Language },
                    }))
                  }
                >
                  <option value="typescript">TypeScript (Strict)</option>
                  <option value="javascript">JavaScript</option>
                </select>
              </label>

              <label className={styles.field}>
                <span className={styles.label}>Next.js Release</span>
                <select
                  className={styles.select}
                  value={config.project.nextVersion}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      project: { ...c.project, nextVersion: e.target.value as NextVersion },
                    }))
                  }
                >
                  <option value="16">Next.js 16 (16.5.3 · proxy.ts)</option>
                  <option value="15">Next.js 15 (15.5.31 · middleware.ts)</option>
                </select>
              </label>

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
              <label className={styles.field}>
                <span className={styles.label}>Database</span>
                <select
                  className={styles.select}
                  value={config.database.provider}
                  onChange={(e) => {
                    const provider = e.target.value as DatabaseProvider;
                    setConfig((c) => ({
                      ...c,
                      database: {
                        provider,
                        orm: provider === "none" ? "none" : c.database.orm === "none" ? "prisma" : c.database.orm,
                      },
                    }));
                  }}
                >
                  <option value="none">No Database</option>
                  <option value="postgresql">PostgreSQL</option>
                  <option value="mysql">MySQL</option>
                  <option value="mariadb">MariaDB</option>
                  <option value="sqlite">SQLite</option>
                  <option value="mongodb">MongoDB</option>
                  <option value="mssql">Microsoft SQL Server</option>
                </select>
              </label>

              <label className={styles.field}>
                <span className={styles.label}>ORM / Driver</span>
                <select
                  className={styles.select}
                  value={config.database.orm}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      database: { ...c.database, orm: e.target.value as OrmProvider },
                    }))
                  }
                >
                  <option value="none">None</option>
                  <option value="prisma">Prisma ORM (v7)</option>
                  <option value="drizzle">Drizzle ORM</option>
                  <option value="typeorm">TypeORM</option>
                  <option value="mongoose">Mongoose (MongoDB)</option>
                  <option value="native">Native Driver</option>
                </select>
              </label>

              <label className={`${styles.field} ${styles.fieldFull}`}>
                <span className={styles.label}>Authentication Provider</span>
                <select
                  className={styles.select}
                  value={config.authentication.provider}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      authentication: { provider: e.target.value as AuthProvider },
                    }))
                  }
                >
                  <option value="none">No Authentication</option>
                  <option value="better-auth">Better Auth (Database-backed + Rate Limited)</option>
                  <option value="authjs">Auth.js / NextAuth v5</option>
                  <option value="clerk">Clerk</option>
                  <option value="supabase-auth">Supabase Auth (SSR)</option>
                  <option value="custom">Custom JWT HTTP-Only Sessions</option>
                </select>
              </label>
            </div>
          </section>

          {/* 4. Styling, UI & State */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>4. Styling, UI &amp; State Management</h2>
            </div>
            <div className={styles.formGrid}>
              <label className={styles.field}>
                <span className={styles.label}>Styling Framework</span>
                <select
                  className={styles.select}
                  value={config.styling.framework}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      styling: { ...c.styling, framework: e.target.value as StylingFramework },
                    }))
                  }
                >
                  <option value="tailwind">Tailwind CSS v4</option>
                  <option value="css-modules">CSS Modules</option>
                  <option value="sass">Sass / SCSS</option>
                  <option value="styled-components">Styled Components</option>
                  <option value="emotion">Emotion</option>
                  <option value="vanilla-extract">Vanilla Extract</option>
                </select>
              </label>

              <label className={styles.field}>
                <span className={styles.label}>UI Component Library</span>
                <select
                  className={styles.select}
                  value={config.styling.componentLibrary}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      styling: { ...c.styling, componentLibrary: e.target.value as ComponentLibrary },
                    }))
                  }
                >
                  <option value="none">None</option>
                  <option value="shadcn">shadcn/ui (Tailwind v4)</option>
                  <option value="radix">Radix UI Themes</option>
                  <option value="mantine">Mantine</option>
                  <option value="mui">Material UI (MUI)</option>
                  <option value="chakra">Chakra UI</option>
                </select>
              </label>

              <label className={styles.field}>
                <span className={styles.label}>Client State</span>
                <select
                  className={styles.select}
                  value={config.stateManagement.client}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      stateManagement: { ...c.stateManagement, client: e.target.value as ClientState },
                    }))
                  }
                >
                  <option value="none">None</option>
                  <option value="zustand">Zustand</option>
                  <option value="redux-toolkit">Redux Toolkit</option>
                  <option value="jotai">Jotai</option>
                  <option value="react-context">React Context</option>
                </select>
              </label>

              <label className={styles.field}>
                <span className={styles.label}>Server State</span>
                <select
                  className={styles.select}
                  value={config.stateManagement.server}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      stateManagement: { ...c.stateManagement, server: e.target.value as ServerState },
                    }))
                  }
                >
                  <option value="none">None</option>
                  <option value="tanstack-query">TanStack Query</option>
                  <option value="swr">SWR</option>
                </select>
              </label>
            </div>
          </section>

          {/* 5. Forms, API, Testing & DevTools */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>5. Forms, API, Testing &amp; DevTools</h2>
            </div>
            <div className={styles.formGrid}>
              <label className={styles.field}>
                <span className={styles.label}>Form Handling</span>
                <select
                  className={styles.select}
                  value={config.forms.library}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      forms: { ...c.forms, library: e.target.value as FormLibrary },
                    }))
                  }
                >
                  <option value="native">Native React Forms</option>
                  <option value="react-hook-form">React Hook Form</option>
                  <option value="tanstack-form">TanStack Form</option>
                </select>
              </label>

              <label className={styles.field}>
                <span className={styles.label}>Validation Library</span>
                <select
                  className={styles.select}
                  value={config.forms.validation}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      forms: { ...c.forms, validation: e.target.value as ValidationLibrary },
                    }))
                  }
                >
                  <option value="zod">Zod</option>
                  <option value="valibot">Valibot</option>
                  <option value="yup">Yup</option>
                  <option value="none">None</option>
                </select>
              </label>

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

              <label className={styles.field}>
                <span className={styles.label}>HTTP Client</span>
                <select
                  className={styles.select}
                  value={config.api.client}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      api: { ...c.api, client: e.target.value as ApiClient },
                    }))
                  }
                >
                  <option value="fetch">Native Fetch (Typed)</option>
                  <option value="axios">Axios</option>
                  <option value="none">None</option>
                </select>
              </label>

              <label className={styles.field}>
                <span className={styles.label}>Logger</span>
                <select
                  className={styles.select}
                  value={config.logging.logger}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      logging: { ...c.logging, logger: e.target.value as LoggerProvider },
                    }))
                  }
                >
                  <option value="console">Console</option>
                  <option value="pino">Pino</option>
                  <option value="winston">Winston</option>
                </select>
              </label>

              <label className={styles.field}>
                <span className={styles.label}>Unit Testing</span>
                <select
                  className={styles.select}
                  value={config.testing.unit}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      testing: { ...c.testing, unit: e.target.value as UnitTestFramework },
                    }))
                  }
                >
                  <option value="vitest">Vitest</option>
                  <option value="jest">Jest</option>
                  <option value="none">None</option>
                </select>
              </label>

              <label className={styles.field}>
                <span className={styles.label}>E2E Testing</span>
                <select
                  className={styles.select}
                  value={config.testing.e2e}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      testing: { ...c.testing, e2e: e.target.value as E2ETestFramework },
                    }))
                  }
                >
                  <option value="none">None</option>
                  <option value="playwright">Playwright</option>
                  <option value="cypress">Cypress</option>
                </select>
              </label>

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
