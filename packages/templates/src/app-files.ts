import type { NextBirzConfig } from "@nextbirz/config";
import { toImportPath, type ResolvedPaths } from "@nextbirz/architecture";

export interface LayoutProviderSpec {
  importName: string;
  importPath: string;
  wrapOrder: number;
  props?: string;
}

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("nextbirz-theme");var d=t==="dark"||((!t||t==="system")&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d);}catch(e){}})();`;

export function renderNextBirzLogoSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512" fill="none">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="512" y2="512" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#111116" />
      <stop offset="100%" stop-color="#09090B" />
    </linearGradient>
    <linearGradient id="accent" x1="256" y1="120" x2="408" y2="392" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38BDF8" />
      <stop offset="55%" stop-color="#6366F1" />
      <stop offset="100%" stop-color="#818CF8" />
    </linearGradient>
  </defs>
  <rect x="16" y="16" width="480" height="480" rx="112" fill="url(#bg)" stroke="#27272A" stroke-width="4" />
  <path d="M124 132C124 125.373 129.373 120 136 120H178C184.627 120 190 125.373 190 132V380C190 386.627 184.627 392 178 392H136C129.373 392 124 386.627 124 380V132Z" fill="#FAFAFA" />
  <path d="M178 120H212L308 328V392H272L178 186V120Z" fill="#FAFAFA" />
  <path d="M276 120H344C374.928 120 398 141.49 398 171C398 196.2 381.4 215.8 356 221.5L276 222V120ZM324 156V186H342C351.941 186 358 180.1 358 171C358 161.9 351.941 156 342 156H324Z" fill="url(#accent)" />
  <path d="M276 244H352C384.033 244 406 266.386 406 298C406 329.614 384.033 352 352 352H308V392H276V244ZM324 280V316H349C359.493 316 366 308.6 366 298C366 287.4 359.493 280 349 280H324Z" fill="url(#accent)" />
  <rect x="348" y="366" width="46" height="26" rx="13" fill="#38BDF8" />
</svg>
`;
}

export function renderThemeToggle(config: NextBirzConfig): string {
  const isTs = config.project.language === "typescript";
  const useTailwind = config.styling.framework === "tailwind";

  const btnAttrs = useTailwind
    ? `className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 shadow-2xs transition hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"`
    : `style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", padding: "0.35rem 0.7rem", borderRadius: "0.5rem", border: "1px solid var(--border)", background: "var(--surface)", color: "var(--fg)", fontSize: "0.78rem", fontWeight: 600, cursor: "pointer" }}`;

  return `"use client";

import { useSyncExternalStore } from "react";

function subscribe(callback${isTs ? ": () => void" : ""}) {
  window.addEventListener("nextbirz-theme-change", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("nextbirz-theme-change", callback);
    window.removeEventListener("storage", callback);
  };
}

function getSnapshot()${isTs ? ': "light" | "dark"' : ""} {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function getServerSnapshot()${isTs ? ': "light" | "dark"' : ""} {
  return "light";
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.classList.toggle("dark", next === "dark");
    try {
      localStorage.setItem("nextbirz-theme", next);
    } catch {
      // Ignore storage errors in restricted environments
    }
    window.dispatchEvent(new Event("nextbirz-theme-change"));
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Toggle light and dark theme"
      ${btnAttrs}
    >
      {theme === "dark" ? (
        <>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2" />
            <path d="M12 20v2" />
            <path d="m4.93 4.93 1.41 1.41" />
            <path d="m17.66 17.66 1.41 1.41" />
            <path d="M2 12h2" />
            <path d="M20 12h2" />
            <path d="m6.34 17.66-1.41 1.41" />
            <path d="m19.07 4.93-1.41 1.41" />
          </svg>
          <span>Light</span>
        </>
      ) : (
        <>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
          </svg>
          <span>Dark</span>
        </>
      )}
    </button>
  );
}
`;
}

export function renderRootLayout(
  config: NextBirzConfig,
  _resolved: ResolvedPaths,
  providers: LayoutProviderSpec[],
  styleImports: string[],
): string {
  const isTs = config.project.language === "typescript";
  const sortedProviders = [...providers].sort((a, b) => a.wrapOrder - b.wrapOrder);

  const importLines: string[] = [];
  if (isTs) {
    importLines.push(`import type { Metadata } from "next";`);
    importLines.push(`import type { ReactNode } from "react";`);
  }

  for (const style of styleImports) {
    importLines.push(`import "${style}";`);
  }

  for (const p of sortedProviders) {
    importLines.push(`import { ${p.importName} } from "${p.importPath}";`);
  }

  let bodyInner = "{children}";
  for (let i = sortedProviders.length - 1; i >= 0; i--) {
    const p = sortedProviders[i]!;
    const propStr = p.props ? ` ${p.props}` : "";
    bodyInner = `<${p.importName}${propStr}>\n          ${bodyInner}\n        </${p.importName}>`;
  }

  const clerkOuter = config.authentication.provider === "clerk";
  if (clerkOuter) {
    importLines.push(`import { ClerkProvider } from "@clerk/nextjs";`);
  }

  const metadataDecl = isTs
    ? `export const metadata: Metadata = {\n  title: "${config.project.name}",\n  description: "${config.project.description}",\n};`
    : `export const metadata = {\n  title: "${config.project.name}",\n  description: "${config.project.description}",\n};`;

  const fnSig = isTs
    ? `export default function RootLayout({ children }: Readonly<{ children: ReactNode }>)`
    : `export default function RootLayout({ children })`;

  const htmlBlock = `<html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: ${JSON.stringify(THEME_INIT_SCRIPT)} }} />
      </head>
      <body>
        ${bodyInner}
      </body>
    </html>`;

  const rendered = clerkOuter ? `<ClerkProvider>\n      ${htmlBlock}\n    </ClerkProvider>` : htmlBlock;

  return `${importLines.join("\n")}

${metadataDecl}

${fnSig} {
  return (
    ${rendered}
  );
}
`;
}

export function renderHomePage(config: NextBirzConfig, resolved: ResolvedPaths): string {
  const stackCards = [
    {
      label: "Framework",
      value: `Next.js ${config.project.nextVersion}`,
      meta: `App Router · ${config.project.rsc ? "React Server Components" : "Client Components"}`,
    },
    {
      label: "Architecture",
      value: resolved.definition.name.replace(" Architecture", ""),
      meta: `Preset: ${config.architecture.preset} · ${resolved.dirs.app}`,
    },
    {
      label: "Styling & UI",
      value:
        config.styling.componentLibrary !== "none"
          ? `${config.styling.framework} + ${config.styling.componentLibrary}`
          : config.styling.framework,
      meta: config.project.language === "typescript" ? "Strict TypeScript" : "JavaScript",
    },
    {
      label: "Database & ORM",
      value:
        config.database.provider !== "none"
          ? `${config.database.provider}${config.database.orm !== "none" ? ` (${config.database.orm})` : ""}`
          : "Not configured",
      meta: config.database.provider !== "none" ? `Layer: ${resolved.dirs.db}` : "Stateless / external API",
    },
    {
      label: "Authentication",
      value: config.authentication.provider !== "none" ? config.authentication.provider : "None",
      meta:
        config.authentication.provider !== "none"
          ? `Boundary: ${resolved.proxyFile}`
          : "Public starter routes",
    },
    {
      label: "State & Testing",
      value:
        config.stateManagement.client !== "none" || config.stateManagement.server !== "none"
          ? [config.stateManagement.client, config.stateManagement.server]
              .filter((v) => v !== "none")
              .join(" · ")
          : "React Built-ins",
      meta: `Tests: ${config.testing.unit}${config.testing.e2e !== "none" ? ` + ${config.testing.e2e}` : ""}`,
    },
  ];

  const useTailwind = config.styling.framework === "tailwind";
  const useCssModule = config.styling.framework === "css-modules";
  const useSass = config.styling.framework === "sass";
  const hasAuth = config.authentication.provider !== "none";
  const isClerk = config.authentication.provider === "clerk";
  const hasHealthApi = config.api.paradigms.includes("route-handlers");
  const themeToggleImport = `${toImportPath(resolved, resolved.importDirs.sharedComponents)}/theme-toggle`;

  if (useTailwind) {
    const cardsJsx = stackCards
      .map(
        (card) => `          <article className="group rounded-2xl border border-zinc-200/80 bg-white/80 p-5 shadow-xs backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900/70 dark:hover:border-zinc-700">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              ${card.label}
            </p>
            <p className="mt-2 text-base font-semibold text-zinc-900 dark:text-zinc-50">
              ${card.value}
            </p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              ${card.meta}
            </p>
          </article>`,
      )
      .join("\n");

    const primaryAction = hasAuth
      ? `<a
              href="/dashboard"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              Open Protected Dashboard
              <span aria-hidden="true">&rarr;</span>
            </a>`
      : hasHealthApi
        ? `<a
              href="/api/health"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              Inspect API Health
              <span aria-hidden="true">&rarr;</span>
            </a>`
        : "";

    const secondaryAction =
      hasAuth && hasHealthApi
        ? `<a
              href="/api/health"
              className="inline-flex items-center justify-center rounded-xl border border-zinc-200 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-900 transition hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
            >
              Check /api/health
            </a>`
        : `<a
              href="#cli-commands"
              className="inline-flex items-center justify-center rounded-xl border border-zinc-200 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-900 transition hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
            >
              Explore CLI Generators
            </a>`;

    return `import { ThemeToggle } from "${themeToggleImport}";

export default function HomePage() {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-zinc-50 text-zinc-950 transition-colors duration-200 dark:bg-zinc-950 dark:text-zinc-50">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-40 -z-0 flex justify-center blur-3xl"
      >
        <div className="h-72 w-[42rem] rounded-full bg-gradient-to-tr from-sky-400/25 via-indigo-500/20 to-emerald-400/20 dark:from-sky-500/20 dark:via-indigo-500/15 dark:to-emerald-500/15" />
      </div>

      <header className="relative z-10 border-b border-zinc-200/80 bg-white/70 backdrop-blur-md dark:border-zinc-800/80 dark:bg-zinc-950/70">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/nextbirz-logo.svg"
              alt="NextBirz logo"
              width={28}
              height={28}
              className="rounded-lg"
            />
            <span className="text-sm font-semibold tracking-tight">${config.project.name}</span>
          </div>
          <nav className="flex items-center gap-2.5 text-xs font-medium text-zinc-600 dark:text-zinc-400">
            <span className="hidden rounded-full border border-zinc-200 bg-zinc-100/80 px-2.5 py-1 sm:inline-block dark:border-zinc-800 dark:bg-zinc-900">
              Next.js ${config.project.nextVersion} · ${config.architecture.preset}
            </span>
            <ThemeToggle />${
              hasAuth
                ? `\n            <a
              href="/dashboard"
              className="rounded-lg bg-zinc-900 px-3 py-1.5 text-white transition hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              Dashboard
            </a>`
                : ""
            }
          </nav>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-5xl flex-1 px-6 py-16 sm:py-20">
        <section className="max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-700 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Scaffolded with NextBirz
          </div>

          <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-zinc-950 sm:text-5xl dark:text-white">
            ${config.project.name}
          </h1>

          <p className="mt-4 text-base leading-relaxed text-zinc-600 sm:text-lg dark:text-zinc-400">
            ${config.project.description}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            ${primaryAction}
            ${secondaryAction}
          </div>
        </section>

        <section className="mt-14">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
              Configured Architecture &amp; Stack
            </h2>
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              Source root: <code className="font-mono text-zinc-800 dark:text-zinc-200">${resolved.dirs.app}</code>
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
${cardsJsx}
          </div>
        </section>

        <section
          id="cli-commands"
          className="mt-12 overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-950 text-zinc-100 shadow-sm dark:border-zinc-800"
        >
          <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-3">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
              <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
              <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
              <span className="ml-2 font-mono text-xs text-zinc-400">NextBirz Generators</span>
            </div>
            <span className="font-mono text-[11px] text-emerald-400">ready</span>
          </div>
          <div className="space-y-2 p-5 font-mono text-xs sm:text-sm">
            <p>
              <span className="select-none text-zinc-500">$ </span>
              <span className="text-sky-300">nextbirz</span> generate module users
            </p>
            <p>
              <span className="select-none text-zinc-500">$ </span>
              <span className="text-sky-300">nextbirz</span> generate component UserCard --client
            </p>
            <p>
              <span className="select-none text-zinc-500">$ </span>
              <span className="text-sky-300">nextbirz</span> doctor
            </p>
          </div>
        </section>
      </main>

      <footer className="relative z-10 mt-auto border-t border-zinc-200/80 bg-white/60 backdrop-blur-sm dark:border-zinc-800/80 dark:bg-zinc-950/60">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 px-6 pt-6 ${isClerk ? "pb-28 sm:pb-24" : "pb-10"} text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between dark:text-zinc-400">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-semibold text-zinc-900 dark:text-zinc-100">NextBirz</span>
            <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-700">·</span>
            <span>${resolved.definition.name}</span>
            <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-700">·</span>
            <code className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
              nextbirz.config.${resolved.ext}
            </code>
          </div>
          <p className="text-zinc-400 dark:text-zinc-500">
            Next.js ${config.project.nextVersion} · ${config.project.language === "typescript" ? "TypeScript" : "JavaScript"}
          </p>
        </div>
      </footer>
    </div>
  );
}
`;
  }

  let styleImport = "";
  if (useCssModule) styleImport = `import styles from "./page.module.css";\n\n`;
  if (useSass) styleImport = `import styles from "./page.module.scss";\n\n`;
  const hasStyles = useCssModule || useSass;

  const cardsMarkup = stackCards
    .map(
      (card) => `          <article${hasStyles ? " className={styles.card}" : ""}>
            <p${hasStyles ? " className={styles.cardLabel}" : ""}>${card.label}</p>
            <p${hasStyles ? " className={styles.cardValue}" : ""}>${card.value}</p>
            <p${hasStyles ? " className={styles.cardMeta}" : ""}>${card.meta}</p>
          </article>`,
    )
    .join("\n");

  return `${styleImport}import { ThemeToggle } from "${themeToggleImport}";

export default function HomePage() {
  return (
    <div${hasStyles ? " className={styles.page}" : ""}>
      <header${hasStyles ? " className={styles.header}" : ""}>
        <div${hasStyles ? " className={styles.brand}" : ""}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/nextbirz-logo.svg"
            alt="NextBirz logo"
            width={28}
            height={28}
            style={{ borderRadius: "0.45rem" }}
          />
          <span>${config.project.name}</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <span>Next.js ${config.project.nextVersion} · ${config.architecture.preset}</span>
          <ThemeToggle />
        </div>
      </header>

      <main${hasStyles ? " className={styles.main}" : ""}>
        <span${hasStyles ? " className={styles.badge}" : ""}>Scaffolded with NextBirz</span>
        <h1${hasStyles ? " className={styles.title}" : ""}>${config.project.name}</h1>
        <p${hasStyles ? " className={styles.subtitle}" : ""}>${config.project.description}</p>

        <div${hasStyles ? " className={styles.actions}" : ""}>
          ${hasAuth ? `<a href="/dashboard"${hasStyles ? " className={styles.primaryBtn}" : ""}>Open Protected Dashboard &rarr;</a>` : ""}
          ${hasHealthApi ? `<a href="/api/health"${hasStyles ? " className={styles.secondaryBtn}" : ""}>Check /api/health</a>` : ""}
        </div>

        <h2${hasStyles ? " className={styles.sectionTitle}" : ""}>Configured Architecture &amp; Stack</h2>
        <div${hasStyles ? " className={styles.grid}" : ""}>
${cardsMarkup}
        </div>

        <pre${hasStyles ? " className={styles.terminal}" : ""}>{\`$ nextbirz generate module users
$ nextbirz generate api products
$ nextbirz doctor\`}</pre>
      </main>
    </div>
  );
}
`;
}

export function renderEnvValidation(
  config: NextBirzConfig,
  envVars: Array<{ key: string; value: string; comment?: string }>,
): string {
  const isTs = config.project.language === "typescript";
  const secretKeys = envVars.filter((v) => !v.key.startsWith("NEXT_PUBLIC_")).map((v) => v.key);

  if (config.forms.validation === "zod") {
    const fields = envVars
      .map((v) => `  ${v.key}: z.string().min(1).optional(),`)
      .join("\n");
    return `import { z } from "zod";

/**
 * Validated environment configuration.
 * Keep real secrets in .env.local (ignored by git) and never expose server keys via NEXT_PUBLIC_.
 */
const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
${fields || "  NEXT_PUBLIC_APP_URL: z.string().url().optional(),"}
});

export const env = envSchema.parse(process.env);
${isTs ? "export type Env = z.infer<typeof envSchema>;\n" : ""}
/**
 * Asserts required server environment variables are configured before serving production traffic.
 */
export function assertServerEnv()${isTs ? ": void" : ""} {
  if (env.NODE_ENV !== "production") return;
  const required = ${JSON.stringify(secretKeys)}${isTs ? " as const" : ""};
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(\`Missing required production environment variables: \${missing.join(", ")}\`);
  }
}
`;
  }

  if (config.forms.validation === "valibot") {
    const fields = envVars
      .map((v) => `  ${v.key}: v.optional(v.string()),`)
      .join("\n");
    return `import * as v from "valibot";

/**
 * Validated environment configuration.
 */
const envSchema = v.object({
  NODE_ENV: v.optional(v.picklist(["development", "test", "production"]), "development"),
${fields || "  NEXT_PUBLIC_APP_URL: v.optional(v.string()),"}
});

export const env = v.parse(envSchema, process.env);

export function assertServerEnv()${isTs ? ": void" : ""} {
  if (env.NODE_ENV !== "production") return;
  const required = ${JSON.stringify(secretKeys)};
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(\`Missing required production environment variables: \${missing.join(", ")}\`);
  }
}
`;
  }

  const keys = envVars.map((v) => `  ${v.key}: process.env.${v.key} ?? "",`).join("\n");
  return `/**
 * Environment configuration helper.
 * Keep real secrets in .env.local (ignored by git).
 */
export const env = {
  NODE_ENV: process.env.NODE_ENV ?? "development",
${keys || '  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",'}
}${isTs ? " as const" : ""};

export function assertServerEnv()${isTs ? ": void" : ""} {
  if (env.NODE_ENV !== "production") return;
  const required = ${JSON.stringify(secretKeys)};
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(\`Missing required production environment variables: \${missing.join(", ")}\`);
  }
}
`;
}

export function renderProjectReadme(
  config: NextBirzConfig,
  resolved: ResolvedPaths,
  scripts: Record<string, string>,
  postInstallNotes: string[],
): string {
  const pm = config.project.packageManager;
  const runCmd = pm === "npm" ? "npm run" : pm;

  const scriptRows = Object.entries(scripts)
    .map(([k, v]) => `| \`${runCmd} ${k}\` | \`${v}\` |`)
    .join("\n");

  const notesBlock =
    postInstallNotes.length > 0
      ? `## Next Steps\n\n${postInstallNotes.map((n) => `- ${n}`).join("\n")}\n\n`
      : "";

  return `# ${config.project.name}

${config.project.description}

Generated with **NextBirz** using the **${resolved.definition.name}** preset.

## Stack Overview

- **Next.js**: v${config.project.nextVersion} (App Router${config.project.rsc ? ", React Server Components" : ""})
- **Language**: ${config.project.language}
- **Architecture**: ${config.architecture.preset} (\`${resolved.dirs.app}\`)
- **Database / ORM**: ${config.database.provider} / ${config.database.orm}
- **Authentication**: ${config.authentication.provider}
- **Styling / UI**: ${config.styling.framework} / ${config.styling.componentLibrary}
- **State**: client=${config.stateManagement.client}, server=${config.stateManagement.server}
- **Forms / Validation**: ${config.forms.library} / ${config.forms.validation}
- **API**: ${config.api.paradigms.join(", ")} (client: ${config.api.client})
- **Testing**: unit=${config.testing.unit}, e2e=${config.testing.e2e}

## Getting Started

\`\`\`bash
${pm} install
cp .env.example .env.local
${runCmd} dev
\`\`\`

${notesBlock}## Available Scripts

| Command | Script |
| :--- | :--- |
${scriptRows}

## Code Generation

Extend this project while keeping full architectural consistency:

\`\`\`bash
npx nextbirz generate module users
npx nextbirz generate component UserCard
npx nextbirz generate service UserService
npx nextbirz generate api users
npx nextbirz doctor
\`\`\`
`;
}
