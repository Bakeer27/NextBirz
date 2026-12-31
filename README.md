<p align="center">
  <img src="./assets/logo.svg" alt="NextBirz Logo" width="112" height="112" />
</p>

<h1 align="center">NextBirz</h1>

<p align="center">
  <strong>A Configurable Next.js Project Architecture, Visual Studio &amp; Code-Generation Framework</strong>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/create-nextbirz"><img src="https://img.shields.io/npm/v/create-nextbirz?label=create-nextbirz&color=0ea5e9" alt="create-nextbirz npm version" /></a>
  <a href="https://www.npmjs.com/package/nextbirz"><img src="https://img.shields.io/npm/v/nextbirz?label=nextbirz&color=6366f1" alt="nextbirz npm version" /></a>
  <a href="https://www.npmjs.com/package/create-nextbirz"><img src="https://img.shields.io/npm/dm/create-nextbirz?label=downloads" alt="npm monthly downloads" /></a>
  <a href="https://github.com/Bakeer27/NextBirz/actions/workflows/ci.yml"><img src="https://github.com/Bakeer27/NextBirz/actions/workflows/ci.yml/badge.svg" alt="CI Status" /></a>
  <a href="https://github.com/Bakeer27/NextBirz/stargazers"><img src="https://img.shields.io/github/stars/Bakeer27/NextBirz?style=flat" alt="GitHub stars" /></a>
  <a href="https://github.com/Bakeer27/NextBirz/issues"><img src="https://img.shields.io/github/issues/Bakeer27/NextBirz" alt="GitHub issues" /></a>
  <a href="https://github.com/Bakeer27/NextBirz/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/Next.js-16%20%7C%2015-black?logo=next.js" alt="Next.js 16 and 15" />
</p>

<p align="center">
  Choose your architecture. Choose your stack. Preview every file live in your browser or CLI. Generate a consistent, security-hardened Next.js app — and keep extending it cleanly on Day 2 and beyond.
</p>

<p align="center">
  <a href="https://nextbirz.vercel.app"><strong>Website</strong></a> ·
  <a href="https://nextbirz.vercel.app/docs"><strong>Documentation</strong></a> ·
  <a href="https://nextbirz.vercel.app/studio"><strong>Live Visual Studio</strong></a> ·
  <a href="https://www.npmjs.com/org/nextbirz"><strong>npm Organization</strong></a> ·
  <a href="https://github.com/Bakeer27/NextBirz/releases"><strong>Releases</strong></a>
</p>

---

## Why NextBirz?

Most starter tools force you into one folder structure or one opinionated stack — and disappear after Day 1.

**NextBirz** is an architecture, compatibility, security, and code-generation layer built on top of **Next.js 16 (Active LTS)** and **Next.js 15 (Maintenance LTS)**:

| Capability | `create-next-app` | Typical Boilerplates | **NextBirz** |
| :--- | :---: | :---: | :---: |
| Selectable Architecture Presets (`standard`, `feature-based`, `clean-architecture`, `modular-monolith`, `custom`) | — | Fixed | **Yes (Config-Driven)** |
| Pre-Generation Technology Compatibility Engine (50 integrations) | — | — | **Yes** |
| Interactive Browser **Visual Project Studio** (`/studio` & `nextbirz ui`) with Live File Preview & `.zip` Export | — | — | **Yes** |
| Stack-Aware Day-2 Code Generators (`module`, `component`, `hook`, `service`, `schema`, `page`, `api`, `test`) | — | — | **Yes** |
| Built-in Security Hardening (CSP, HSTS, In-Handler Auth Guards, Auth Rate Limiting, Path-Traversal Protection) | — | Partial | **Yes (Default)** |
| Project Health & Drift Diagnostics (`nextbirz doctor`) | — | — | **Yes** |

---

## Installation & Quick Start

### Option 1: One-Line CLI via npm (Recommended)

```bash
# Create a new project with the interactive wizard (no global install needed)
npx create-nextbirz@latest my-project

# Quick start with recommended defaults
npx create-nextbirz@latest my-project --yes

# Preview every file before writing to disk
npx create-nextbirz@latest my-project --dry-run

# Or install the CLI globally for Day-2 code generation across all projects
npm install -g nextbirz

# Or install individual framework packages programmatically
npm install @nextbirz/core @nextbirz/compatibility
```

### Option 2: Run Directly from GitHub Source (Includes Local Visual Studio)

```bash
git clone https://github.com/Bakeer27/NextBirz.git
cd NextBirz
pnpm install
pnpm -r run build

# 1. Interactive CLI Wizard
node packages/create-nextbirz/dist/index.js ../my-project

# 2. Or launch the NextBirz Visual Studio UI in your browser
node packages/cli/dist/bin.js ui --port 3333
# Open http://localhost:3333/studio
```

### Start Your Generated Project

```bash
cd ../my-project
pnpm install
cp .env.example .env.local
pnpm dev
```

*(If you selected Prisma or Drizzle, set `DATABASE_URL` in `.env.local`, then run `pnpm db:generate` and `pnpm db:migrate`.)*

---

## Visual Project Studio (`nextbirz ui`)

Prefer a visual experience over terminal prompts? Try the live hosted studio directly in your browser at **[nextbirz.vercel.app/studio](https://nextbirz.vercel.app/studio)** (with live file preview and `.zip` download), or launch **NextBirz Visual Studio** locally from any folder:

```bash
nextbirz ui --port 3333
```

Then open **`http://localhost:3333/studio`** to:
- Start from curated **Starter Recipes** (*Minimal Next.js 16*, *SaaS Starter*, *Clean Enterprise*, *Modular Monolith*) or customize every technology individually.
- See **real-time compatibility validation** before generating a single file.
- Browse the **live generated file tree and inspect exact source code** as you toggle options.
- Click **Generate Project to Folder** (locally, with conflict detection & overwrite confirmation) or **Download `.zip`** (also works in the hosted studio at [nextbirz.vercel.app/studio](https://nextbirz.vercel.app/studio)).

---

## Day-2 CLI Command Reference

Inside any project generated by NextBirz, the CLI reads `nextbirz.config.ts` automatically so generated code matches your chosen architecture, ORM (e.g., Prisma vs Drizzle vs Mongoose), validation library (Zod / Valibot / Yup), auth provider, and test runner.

### Project Creation
```bash
create-nextbirz my-project                         # Interactive wizard
create-nextbirz my-project --yes                   # Non-interactive defaults
create-nextbirz my-project --dry-run               # Preview files without writing
create-nextbirz my-project --preset clean-architecture
create-nextbirz my-project --config ./team.config.ts
nextbirz init my-project                           # Same wizard via nextbirz CLI
nextbirz ui --port 3333                            # Launch Visual Project Studio
```

### Stack-Aware Code Generators (`nextbirz generate` / `nextbirz g`)
```bash
nextbirz generate module users                     # Full feature/module slice + barrel export
nextbirz generate component UserCard --client      # Client or Server React component
nextbirz generate component Badge --feature users  # Scoped inside a specific feature
nextbirz generate hook useUsers                    # TanStack Query / SWR / React hook
nextbirz generate service UserService              # Prisma / Drizzle / Mongoose / TypeORM service
nextbirz generate schema UserSchema                # Zod / Valibot / Yup validation schema
nextbirz generate page dashboard/settings          # Next.js App Router page
nextbirz generate api users                        # Route Handler with auth guard + validation
nextbirz generate test UserService                 # Vitest or Jest test file
```

*Add `--dry-run` to preview files or `--force` to overwrite existing files.*

### Configuration, Architecture & Diagnostics
```bash
nextbirz config                                    # Print full resolved config
nextbirz config list                               # Human-readable stack summary
nextbirz config validate                           # Validate schema & tech compatibility

nextbirz architecture list                         # List all 5 architecture presets
nextbirz architecture info clean-architecture      # Inspect directory map & boundaries
nextbirz architecture create my-org-layout         # Scaffold custom architecture JSON
nextbirz architecture validate .nextbirz/architectures/my-org-layout.architecture.json

nextbirz doctor                                    # Audit config, deps, App Router, proxy.ts & env
nextbirz update                                    # Check supported Next.js & integration versions
nextbirz info                                      # Print CLI, Node.js, and project diagnostics
```

---

## Configuration Example (`nextbirz.config.ts`)

Every generated project includes a typed, versioned `nextbirz.config.ts` file (NextBirz also accepts concise shorthand configs):

```ts
export default {
  name: "acme-saas",
  architecture: "feature-based",
  language: "typescript",
  nextVersion: "16",
  database: {
    provider: "postgresql",
    orm: "prisma",
  },
  authentication: {
    provider: "better-auth",
  },
  styling: {
    framework: "tailwind",
    componentLibrary: "shadcn",
  },
  stateManagement: {
    client: "zustand",
    server: "tanstack-query",
  },
  validation: {
    provider: "zod",
  },
  testing: {
    unit: "vitest",
    e2e: "playwright",
  },
};
```

---

## Built-in Security & UX Defaults

- **CLI & Studio Safety**: Strict validation on project, module, route, and custom architecture names; path-traversal blocking across generators, virtual filesystem, and custom JSON presets; allowlisted child-process execution with argument arrays (`shell: false`); explicit confirmation before overwriting existing files; localhost-only gating for `nextbirz ui` disk writes.
- **Generated App Hardening**: Content Security Policy (dev-safe `'unsafe-eval'` disabled in production), HSTS, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, and `Permissions-Policy`; `.env*` secrets ignored in `.gitignore` (keeping `.env.example`); environment validation with `assertServerEnv()`; input validation in Route Handlers and Server Actions; server-side `requireAuth()` and `requireRole()` guards inside handlers and actions (never relying solely on `proxy.ts` or `middleware.ts`); and rate limiting (`429 Too Many Requests` + `Retry-After`) on authentication endpoints.
- **Modern Starter UI**: Responsive Light/Dark mode toggle with no-flash pre-hydration loading, custom NextBirz SVG emblem & favicon, and styled auth/dashboard starter pages.

See [SECURITY.md](./SECURITY.md) for our security policy and vulnerability reporting process.

---

## Supported Technology Matrix

| Domain | Supported Options |
| :--- | :--- |
| **Next.js Releases** | Next.js 16 (`16.5.3` with `proxy.ts` & ESLint 9 flat config), Next.js 15 (`15.5.31` with `middleware.ts`) |
| **Architecture Presets** | Standard, Feature-Based, Clean Architecture, Modular Monolith, Custom |
| **Databases** | PostgreSQL, MySQL, MariaDB, SQLite, MongoDB, Microsoft SQL Server, None |
| **ORMs & Drivers** | Prisma ORM (v7 `prisma.config.ts` + SQL driver adapters), Drizzle ORM, TypeORM, Mongoose, Native Driver |
| **Authentication** | Better Auth, Auth.js (NextAuth v5), Clerk, Supabase Auth, Custom JWT Sessions, None |
| **Styling** | Tailwind CSS v4 (`@tailwindcss/postcss`), CSS Modules, Sass/SCSS, Styled Components, Emotion, Vanilla Extract |
| **UI Libraries** | shadcn/ui, Radix UI Themes, Mantine, Material UI (MUI), Chakra UI, None |
| **State Management** | Client: Zustand, Redux Toolkit, Jotai, React Context · Server: TanStack Query, SWR |
| **Forms & Validation** | React Hook Form, TanStack Form, Native · Zod, Valibot, Yup |
| **API & Clients** | Route Handlers, Server Actions, tRPC v11, REST Client, GraphQL Client, External Backend · Fetch, Axios |
| **Testing** | Unit: Vitest 4, Jest · E2E: Playwright, Cypress · React Testing Library |
| **Logging & Monitoring** | Pino, Winston, Console · Sentry, OpenTelemetry |
| **Developer Tools** | Docker & Compose, Husky, lint-staged, Commitlint, GitHub Actions CI, Dependabot, Changesets, Storybook, Bundle Analyzer, Env Validation, OpenAPI, Security Headers |

---

## Published npm Packages

All packages are published publicly under the [`nextbirz` npm organization](https://www.npmjs.com/org/nextbirz):

| Package | Version | Role |
| :--- | :---: | :--- |
| [`create-nextbirz`](https://www.npmjs.com/package/create-nextbirz) | `1.0.0` | Zero-install `npx create-nextbirz@latest` entry point |
| [`nextbirz`](https://www.npmjs.com/package/nextbirz) | `1.0.0` | Interactive CLI (`init`, `generate`, `config`, `architecture`, `doctor`, `ui`) |
| [`@nextbirz/core`](https://www.npmjs.com/package/@nextbirz/core) | `1.0.0` | Project orchestrator, safe virtual filesystem & doctor engine |
| [`@nextbirz/config`](https://www.npmjs.com/package/@nextbirz/config) | `1.0.0` | Versioned Zod v4 schemas, defaults & static config loader |
| [`@nextbirz/compatibility`](https://www.npmjs.com/package/@nextbirz/compatibility) | `1.0.0` | 50-integration metadata registry & compatibility validator |
| [`@nextbirz/architecture`](https://www.npmjs.com/package/@nextbirz/architecture) | `1.0.0` | Architecture presets, path resolver & custom JSON validator |
| [`@nextbirz/templates`](https://www.npmjs.com/package/@nextbirz/templates) | `1.0.0` | Composable Next.js 16 / 15 config, CSP, layout & theme templates |
| [`@nextbirz/integrations`](https://www.npmjs.com/package/@nextbirz/integrations) | `1.0.0` | Modular DB, ORM, Auth, UI, State, API, Testing & DevTools contributors |
| [`@nextbirz/generators`](https://www.npmjs.com/package/@nextbirz/generators) | `1.0.0` | Stack-aware Day-2 code generators |

## Monorepo Architecture

```text
NextBirz/
├── apps/
│   └── docs/                    # Documentation site + Visual Project Studio (/studio)
├── packages/
│   ├── config/                  # @nextbirz/config — Zod v4 schemas, defaults & config loader
│   ├── compatibility/           # @nextbirz/compatibility — 50-integration registry & validator
│   ├── architecture/            # @nextbirz/architecture — Presets, path resolver & custom JSON validator
│   ├── templates/               # @nextbirz/templates — Composable Next.js 16/15 file templates
│   ├── integrations/            # @nextbirz/integrations — Modular DB/ORM/Auth/UI/State/API/Test contributors
│   ├── core/                    # @nextbirz/core — Orchestrator, safe VirtualFileSystem & project doctor
│   ├── generators/              # @nextbirz/generators — Stack-aware Day-2 code generators
│   ├── cli/                     # nextbirz — Interactive CLI & Visual Studio launcher
│   └── create-nextbirz/         # create-nextbirz — Zero-install npx entry point
├── examples/
│   ├── basic-nextjs/
│   ├── feature-based/
│   ├── clean-architecture/
│   └── modular-monolith/
├── scripts/
└── tests/
```

---

## Development & Contributing

```bash
pnpm install
pnpm -r run build
pnpm -r run typecheck
pnpm test
pnpm audit
node scripts/generate-examples.mjs
```

Start the local docs & Visual Studio app:

```bash
pnpm --filter @nextbirz/docs dev
# http://localhost:3001 and http://localhost:3001/studio
```

## Community & Contributing

- **Documentation**: [nextbirz.vercel.app/docs](https://nextbirz.vercel.app/docs)
- **Live Visual Studio**: [nextbirz.vercel.app/studio](https://nextbirz.vercel.app/studio)
- **Contributing Guide**: [CONTRIBUTING.md](./CONTRIBUTING.md)
- **Code of Conduct**: [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md)
- **Security Policy**: [SECURITY.md](./SECURITY.md)
- **Support**: [SUPPORT.md](./SUPPORT.md)
- **Issue Tracker**: [GitHub Issues](https://github.com/Bakeer27/NextBirz/issues)

## License

MIT — see [LICENSE](./LICENSE).
