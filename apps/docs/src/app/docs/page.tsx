import type { Metadata } from "next";
import { listArchitecturePresets } from "@nextbirz/architecture";
import { NEXT_VERSION_MAP, listIntegrations } from "@nextbirz/compatibility";
import { DocsThemeToggle } from "../theme-toggle";
import styles from "./docs.module.css";

export const metadata: Metadata = {
  title: "Documentation — NextBirz",
  description:
    "Complete NextBirz documentation: CLI reference, Visual Studio, architecture presets, integrations, code generators, security defaults, and SDK API.",
};

const NAV_GROUPS = [
  {
    title: "Getting Started",
    items: [
      { id: "introduction", label: "1. Introduction" },
      { id: "installation", label: "2. Installation" },
      { id: "quickstart", label: "3. Quick Start" },
      { id: "visual-studio", label: "4. Visual Studio UI" },
    ],
  },
  {
    title: "Core Concepts",
    items: [
      { id: "cli-reference", label: "5. CLI Reference" },
      { id: "architectures", label: "6. Architecture Presets" },
      { id: "configuration", label: "7. Configuration Reference" },
      { id: "generators", label: "8. Code Generators" },
      { id: "compatibility", label: "9. Compatibility Engine" },
    ],
  },
  {
    title: "Integrations",
    items: [
      { id: "database-orm", label: "10. Databases & ORMs" },
      { id: "authentication", label: "11. Authentication" },
      { id: "styling-ui", label: "12. Styling & UI" },
      { id: "state-api", label: "13. State, Forms & API" },
    ],
  },
  {
    title: "Production & Reference",
    items: [
      { id: "security", label: "14. Security Defaults" },
      { id: "deployment", label: "15. Deployment" },
      { id: "sdk-api", label: "16. SDK & API" },
      { id: "migration", label: "17. Migration & Upgrades" },
      { id: "troubleshooting", label: "18. Troubleshooting & FAQ" },
    ],
  },
];

export default function DocsReferencePage() {
  const presets = listArchitecturePresets();
  const integrations = listIntegrations();
  const next16 = NEXT_VERSION_MAP["16"].next;
  const next15 = NEXT_VERSION_MAP["15"].next;

  return (
    <div className={styles.shell}>
      <header className={styles.topbar}>
        <div className={styles.topbarInner}>
          <a
            href="/"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.65rem",
              color: "var(--fg)",
              textDecoration: "none",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.svg" alt="NextBirz logo" width={30} height={30} style={{ borderRadius: 8 }} />
            <strong>NextBirz Docs</strong>
          </a>

          <nav style={{ display: "flex", alignItems: "center", gap: "1.15rem", fontSize: "0.85rem" }}>
            <a href="/" style={{ color: "var(--muted)", textDecoration: "none" }}>
              Home
            </a>
            <a href="/studio" style={{ color: "var(--fg)", textDecoration: "none", fontWeight: 700 }}>
              Visual Studio
            </a>
            <a
              href="https://github.com/Bakeer27/NextBirz"
              target="_blank"
              rel="noreferrer"
              style={{ color: "var(--muted)", textDecoration: "none" }}
            >
              GitHub
            </a>
            <DocsThemeToggle />
          </nav>
        </div>
      </header>

      <div className={styles.layout}>
        <aside className={styles.sidebar}>
          {NAV_GROUPS.map((group) => (
            <div key={group.title}>
              <p className={styles.sidebarHeading}>{group.title}</p>
              <ul className={styles.navList}>
                {group.items.map((item) => (
                  <li key={item.id}>
                    <a href={`#${item.id}`} className={styles.navLink}>
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </aside>

        <main className={styles.content}>
          {/* 1. Introduction */}
          <section id="introduction" className={styles.section}>
            <h2>1. Introduction to NextBirz</h2>
            <p>
              <strong>NextBirz</strong> is a configurable architecture, scaffolding, compatibility, and
              code-generation framework built on top of <strong>Next.js {next16} (Active LTS)</strong> and{" "}
              <strong>Next.js {next15} (Maintenance LTS)</strong>.
            </p>
            <p>
              Rather than locking you into one ORM, auth library, or folder layout, NextBirz separates
              software architecture from technology choices through a versioned <code>nextbirz.config.ts</code>{" "}
              file — supporting both Day-1 scaffolding and Day-2 stack-aware code generation.
            </p>
          </section>

          {/* 2. Installation */}
          <section id="installation" className={styles.section}>
            <h2>2. Installation Guide</h2>
            <p>Requires Node.js <code>&gt;= 20.0.0</code>. Choose zero-install scaffolding or global CLI installation:</p>
            <pre>{`# Create a new project without installing globally
npx create-nextbirz@latest my-app

# Install the CLI globally for Day-2 generators & doctor
npm install -g nextbirz

# Or install SDK packages programmatically
npm install @nextbirz/core @nextbirz/compatibility`}</pre>
          </section>

          {/* 3. Quick Start */}
          <section id="quickstart" className={styles.section}>
            <h2>3. Quick Start</h2>
            <pre>{`# Interactive wizard
npx create-nextbirz@latest my-app

# Or non-interactive defaults with a specific architecture preset
npx create-nextbirz@latest my-app --yes --preset feature-based

# Preview generated files without writing to disk
npx create-nextbirz@latest my-app --dry-run

cd my-app
pnpm install
cp .env.example .env.local
pnpm dev`}</pre>
          </section>

          {/* 4. Visual Studio */}
          <section id="visual-studio" className={styles.section}>
            <h2>4. Visual Project Studio (<code>/studio</code> &amp; <code>nextbirz ui</code>)</h2>
            <p>
              NextBirz includes an interactive browser-based <strong>Visual Project Studio</strong> at{" "}
              <a href="/studio" style={{ color: "var(--accent)" }}>/studio</a> powered by the exact same{" "}
              <code>@nextbirz/core</code> and <code>@nextbirz/compatibility</code> engines as the CLI.
            </p>
            <ul>
              <li><strong>Launch locally</strong> (from a cloned NextBirz monorepo): run <code>nextbirz ui --port 3333</code> and open <code>http://127.0.0.1:3333/studio</code>.</li>
              <li><strong>Configure project &amp; recipes</strong>: start from curated Starter Recipes (Minimal Next.js 16, SaaS Starter, Clean Enterprise, Modular Monolith) or customize every setting manually.</li>
              <li><strong>Choose architecture &amp; integrations</strong>: switch between all 5 architecture presets and {integrations.length} registered integrations with live compatibility validation.</li>
              <li><strong>Preview generated files live</strong>: filter the virtual file tree and inspect exact generated TypeScript/JavaScript source code before writing anything.</li>
              <li><strong>Download or generate locally</strong>: click <em>Download .zip</em> anywhere (including hosted web deployments), or <em>Generate Project to Folder</em> when launched locally via <code>nextbirz ui</code> (protected by localhost origin checks and overwrite confirmation).</li>
            </ul>
          </section>

          {/* 5. CLI Reference */}
          <section id="cli-reference" className={styles.section}>
            <h2>5. CLI Reference</h2>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Command</th>
                    <th>Purpose</th>
                  </tr>
                </thead>
                <tbody>
                  <tr><td><code>create-nextbirz [dir]</code></td><td>Interactive wizard (supports <code>--yes</code>, <code>--dry-run</code>, <code>--skip-install</code>, <code>--preset</code>, <code>--config</code>, <code>--force</code>)</td></tr>
                  <tr><td><code>nextbirz init [dir]</code></td><td>Same interactive wizard through the <code>nextbirz</code> binary</td></tr>
                  <tr><td><code>nextbirz generate &lt;type&gt; &lt;name&gt;</code></td><td>Generate <code>module</code>, <code>component</code>, <code>hook</code>, <code>service</code>, <code>schema</code>, <code>page</code>, <code>api</code>, or <code>test</code></td></tr>
                  <tr><td><code>nextbirz config [list|validate]</code></td><td>Inspect resolved stack summary or validate <code>nextbirz.config.ts</code></td></tr>
                  <tr><td><code>nextbirz architecture list</code></td><td>List all 5 built-in architecture presets</td></tr>
                  <tr><td><code>nextbirz architecture info &lt;preset&gt;</code></td><td>Display directory map and module boundaries for a preset</td></tr>
                  <tr><td><code>nextbirz architecture create &lt;name&gt;</code></td><td>Create a custom <code>.architecture.json</code> preset template</td></tr>
                  <tr><td><code>nextbirz architecture validate &lt;file&gt;</code></td><td>Validate custom architecture JSON and reject paths outside the project</td></tr>
                  <tr><td><code>nextbirz doctor</code></td><td>Audit config schema, compatibility, dependencies, App Router paths, and Next.js 16 <code>proxy.ts</code> convention</td></tr>
                  <tr><td><code>nextbirz ui [--port 3333]</code></td><td>Launch local Visual Project Studio bound to <code>127.0.0.1</code></td></tr>
                  <tr><td><code>nextbirz update</code> / <code>nextbirz info</code></td><td>Show supported Next.js release targets and environment diagnostics</td></tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* 6. Architecture Presets */}
          <section id="architectures" className={styles.section}>
            <h2>6. Architecture Presets ({presets.length})</h2>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Preset ID</th>
                    <th>Name</th>
                    <th>App / DB Paths</th>
                    <th>Summary</th>
                  </tr>
                </thead>
                <tbody>
                  {presets.map((p) => (
                    <tr key={p.id}>
                      <td><code>{p.id}</code></td>
                      <td><strong>{p.name}</strong></td>
                      <td><code>{p.directories.app}</code> · <code>{p.directories.db}</code></td>
                      <td>{p.summary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 7. Configuration Reference */}
          <section id="configuration" className={styles.section}>
            <h2>7. Configuration Reference (<code>nextbirz.config.ts</code>)</h2>
            <p>
              Schema version <code>1.0.0</code> validated via Zod v4 in <code>@nextbirz/config</code>.
              Supports both full structured configs and concise shorthand objects:
            </p>
            <pre>{`export default {
  name: "my-saas",
  architecture: "feature-based",
  language: "typescript",
  nextVersion: "16",
  database: { provider: "postgresql", orm: "prisma" },
  authentication: { provider: "better-auth" },
  styling: { framework: "tailwind", componentLibrary: "shadcn" },
  stateManagement: { client: "zustand", server: "tanstack-query" },
  validation: { provider: "zod" },
  testing: { unit: "vitest", e2e: "playwright" },
};`}</pre>
          </section>

          {/* 8. Code Generators */}
          <section id="generators" className={styles.section}>
            <h2>8. Stack-Aware Code Generators</h2>
            <p>
              Generators read <code>nextbirz.config.ts</code> and emit code matching your actual stack:
              Prisma services in Prisma projects, Drizzle queries in Drizzle projects, Mongoose models
              in Mongoose projects, Zod/Valibot/Yup schemas matching <code>forms.validation</code>,
              and <code>requireAuth()</code> guards inside API routes &amp; Server Actions when auth is enabled.
            </p>
            <pre>{`nextbirz generate module users
nextbirz generate component UserCard --client --feature users
nextbirz generate hook useUsers --feature users
nextbirz generate service UserService
nextbirz generate schema UserSchema
nextbirz generate page dashboard/settings
nextbirz generate api users
nextbirz generate test UserService`}</pre>
          </section>

          {/* 9. Compatibility Engine */}
          <section id="compatibility" className={styles.section}>
            <h2>9. Compatibility Validation Engine</h2>
            <p>
              <code>@nextbirz/compatibility</code> validates your configuration before any file is written:
            </p>
            <ul>
              <li>Blocks ORM selection when <code>database.provider === &quot;none&quot;</code>.</li>
              <li>Enforces supported database engines per ORM (e.g., blocks Mongoose + PostgreSQL and Drizzle + MongoDB/MSSQL).</li>
              <li>Requires Tailwind CSS when selecting <code>shadcn/ui</code>.</li>
              <li>Requires a database when selecting <code>better-auth</code>.</li>
              <li>Requires TypeScript when enabling <code>tRPC v11</code>.</li>
              <li>Surfaces clear warnings for Prisma v6 MongoDB mode, CSS-in-JS RSC registries, and Husky/lint-staged pairings.</li>
            </ul>
          </section>

          {/* 10. Database & ORM */}
          <section id="database-orm" className={styles.section}>
            <h2>10. Database &amp; ORM Integrations</h2>
            <ul>
              <li><strong>Databases</strong>: PostgreSQL, MySQL, MariaDB, SQLite, MongoDB, Microsoft SQL Server, or None.</li>
              <li><strong>Prisma ORM</strong>: Generates Prisma 7 <code>prisma.config.ts</code> (<code>defineConfig</code> + <code>env</code>), SQL driver adapters (<code>@prisma/adapter-pg</code>, <code>@prisma/adapter-mariadb</code>, <code>@prisma/adapter-better-sqlite3</code>, <code>@prisma/adapter-mssql</code>), <code>serverExternalPackages</code>, and singleton client (Prisma 6 compatibility track for MongoDB).</li>
              <li><strong>Drizzle ORM</strong>: Generates <code>drizzle.config.ts</code> with <code>dialect</code>, table schema, client instance (<code>postgres</code>, <code>mysql2</code>, <code>better-sqlite3</code>), and <code>db:generate</code>/<code>db:migrate</code>/<code>db:studio</code> scripts.</li>
              <li><strong>Mongoose, TypeORM &amp; Native Drivers</strong>: Cached connection utilities, starter schemas/entities, and driver pooling.</li>
            </ul>
          </section>

          {/* 11. Authentication */}
          <section id="authentication" className={styles.section}>
            <h2>11. Authentication Integrations</h2>
            <ul>
              <li><strong>Better Auth</strong>: Wired directly to Prisma, Drizzle, MongoDB, or SQLite adapter, rate-limited <code>app/api/auth/[...all]/route.ts</code>, client helper, login page, and protected dashboard.</li>
              <li><strong>Auth.js (NextAuth v5)</strong>: Configured <code>auth.ts</code>, rate-limited <code>app/api/auth/[...nextauth]/route.ts</code>, GitHub OAuth starter, and server guard.</li>
              <li><strong>Clerk</strong>: Wraps root layout in <code>&lt;ClerkProvider&gt;</code>, configures <code>clerkMiddleware</code>, sign-in route, and Clerk CSP allowances.</li>
              <li><strong>Supabase Auth</strong>: Async <code>await cookies()</code> SSR client, browser client, session refresh proxy/middleware, and dashboard guard.</li>
              <li><strong>Custom JWT Sessions</strong>: HTTP-only signed JWT sessions using <code>jose</code> plus a rate-limited, validated <code>/api/auth/login</code> route.</li>
              <li><strong>Next.js 16 vs 15</strong>: Generates <code>proxy.ts</code> (Node.js runtime) for Next.js 16 and <code>middleware.ts</code> for Next.js 15.</li>
            </ul>
          </section>

          {/* 12. Styling & UI */}
          <section id="styling-ui" className={styles.section}>
            <h2>12. Styling &amp; UI Integrations</h2>
            <ul>
              <li><strong>Tailwind CSS v4</strong>: CSS-first <code>@import &quot;tailwindcss&quot;;</code>, <code>@tailwindcss/postcss</code>, and class-based Light/Dark mode (<code>@custom-variant dark</code>).</li>
              <li><strong>shadcn/ui</strong>: Generates <code>components.json</code>, Tailwind v4 <code>@theme inline</code> tokens, <code>cn()</code> utility, and starter <code>Button</code> component.</li>
              <li><strong>CSS Modules, Sass/SCSS, Styled Components, Emotion, Vanilla Extract</strong>: Scoped stylesheets, App Router SSR registries, and Next.js plugin wiring.</li>
              <li><strong>UI Libraries</strong>: Radix UI Themes, Mantine, Material UI (<code>AppRouterCacheProvider</code>), and Chakra UI providers auto-wired into <code>app/layout.tsx</code>.</li>
            </ul>
          </section>

          {/* 13. State, Forms & API */}
          <section id="state-api" className={styles.section}>
            <h2>13. State Management, Forms &amp; API Integrations</h2>
            <ul>
              <li><strong>Client State</strong>: Zustand, Redux Toolkit, Jotai, or React Context.</li>
              <li><strong>Server State</strong>: TanStack Query v5 or SWR.</li>
              <li><strong>Forms &amp; Validation</strong>: React Hook Form (with <code>@hookform/resolvers</code>), TanStack Form, or native forms paired with Zod v4, Valibot, or Yup.</li>
              <li><strong>API Paradigms</strong>: Next.js Route Handlers, Server Actions, tRPC v11 (<code>fetchRequestHandler</code> + <code>@trpc/tanstack-react-query</code>), typed Fetch/Axios REST client, GraphQL (<code>graphql-request</code>), and external backend configuration.</li>
            </ul>
          </section>

          {/* 14. Security Defaults */}
          <section id="security" className={styles.section}>
            <h2>14. Security Defaults</h2>
            <ul>
              <li><strong>Security Headers + CSP</strong>: <code>Content-Security-Policy</code> (dev-only <code>unsafe-eval</code> removed in production), <code>Strict-Transport-Security</code>, <code>X-Frame-Options: DENY</code>, <code>X-Content-Type-Options: nosniff</code>, <code>Referrer-Policy</code>, and <code>Permissions-Policy</code>.</li>
              <li><strong>In-Handler Authorization</strong>: Generated <code>requireAuth()</code> and <code>requireRole()</code> guards inside Route Handlers and Server Actions — never relying solely on <code>proxy.ts</code> or <code>middleware.ts</code>.</li>
              <li><strong>Rate Limiting</strong>: Local sliding/fixed-window rate limiter returning HTTP <code>429</code> + <code>Retry-After</code> on authentication endpoints.</li>
              <li><strong>CLI &amp; Env Hardening</strong>: Strict path-traversal blocking, allowlisted child-process execution with <code>shell: false</code>, explicit overwrite confirmations, <code>.env*</code> ignored in <code>.gitignore</code>, and <code>assertServerEnv()</code> validation.</li>
            </ul>
          </section>

          {/* 15. Deployment */}
          <section id="deployment" className={styles.section}>
            <h2>15. Deployment Instructions</h2>
            <p>Generated projects deploy cleanly to Vercel, Docker, or any Node.js 20+ host:</p>
            <pre>{`# Production build & start
pnpm install --frozen-lockfile
pnpm build
pnpm start

# Or with Docker (when Docker devtool is enabled)
docker compose up --build`}</pre>
          </section>

          {/* 16. SDK & API */}
          <section id="sdk-api" className={styles.section}>
            <h2>16. Programmatic SDK &amp; API</h2>
            <pre>{`import { defineConfig } from "@nextbirz/config";
import { validateCompatibility } from "@nextbirz/compatibility";
import { planProjectGeneration, generateProject } from "@nextbirz/core";

const config = defineConfig({
  name: "api-demo",
  architecture: "clean-architecture",
  database: { provider: "sqlite", orm: "drizzle" },
});

const compat = validateCompatibility(config);
if (!compat.valid) throw new Error("Invalid stack");

const plan = planProjectGeneration(config);
console.log(plan.vfs.listFiles());

generateProject(config, "./api-demo", { dryRun: false, overwrite: false });`}</pre>
          </section>

          {/* 17. Migration & Upgrades */}
          <section id="migration" className={styles.section}>
            <h2>17. Migration &amp; Upgrade Guides</h2>
            <ul>
              <li><strong>Next.js 15 &rarr; 16</strong>: Rename <code>middleware.ts</code> to <code>proxy.ts</code>, rename exported function <code>middleware</code> to <code>proxy</code>, switch <code>lint</code> script from <code>next lint</code> to <code>eslint .</code>, and run <code>nextbirz doctor</code> to check for legacy files.</li>
              <li><strong>Prisma 6 &rarr; 7 (SQL)</strong>: Move datasource <code>url</code> from <code>prisma/schema.prisma</code> into <code>prisma.config.ts</code> and configure the matching driver adapter (e.g., <code>@prisma/adapter-pg</code>).</li>
            </ul>
          </section>

          {/* 18. Troubleshooting & FAQ */}
          <section id="troubleshooting" className={styles.section}>
            <h2>18. Troubleshooting &amp; FAQ</h2>
            <div className={styles.callout}>
              <strong>Why did pnpm block esbuild build scripts during install?</strong>
              <p style={{ marginTop: "0.35rem", marginBottom: 0 }}>
                pnpm v11/12 blocks lifecycle scripts by default. Approve them via{" "}
                <code>pnpm approve-builds</code> or pass <code>--allow-build=esbuild</code>.
              </p>
            </div>
            <div className={styles.callout}>
              <strong>Why does <code>nextbirz doctor</code> warn about <code>middleware.ts</code>?</strong>
              <p style={{ marginTop: "0.35rem", marginBottom: 0 }}>
                In Next.js 16, <code>middleware.ts</code> is deprecated in favor of <code>proxy.ts</code> on the Node.js runtime.
              </p>
            </div>
            <div className={styles.callout}>
              <strong>Does NextBirz lock me into a runtime dependency?</strong>
              <p style={{ marginTop: "0.35rem", marginBottom: 0 }}>
                No. Generated projects are standard Next.js apps with zero runtime dependency on NextBirz packages.
              </p>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
