<p align="center">
  <img src="./assets/logo.svg" alt="NextBirz Logo" width="112" height="112" />
</p>

<h1 align="center">NextBirz</h1>

<p align="center">
  <strong>A Configurable Next.js Project Architecture &amp; Scaffolding Framework</strong>
</p>

Choose your architecture. Choose your technology stack. Choose your folder structure. Generate a consistent, production-oriented Next.js application and extend it with architecture-aware generators.

NextBirz is an architecture, configuration, compatibility, security, and code-generation layer built on top of **Next.js 16 (Active LTS)** and **Next.js 15 (Maintenance LTS)** — never locking you into a single ORM, database, auth provider, styling engine, or folder layout.

---

## Quick Start

### Run from Source (Recommended before npm publish)

```bash
git clone <your-repo-url>
cd NextBirz
pnpm install
pnpm -r run build

# Launch the interactive CLI wizard
node packages/create-nextbirz/dist/index.js ../my-project

# Or launch NextBirz Visual Studio UI in your browser (creates projects directly in your current folder!)
node packages/cli/dist/bin.js ui --port 3333

# Non-interactive quick start with defaults
node packages/create-nextbirz/dist/index.js ../my-project --yes

# Preview every file without writing to disk
node packages/create-nextbirz/dist/index.js ../my-project --dry-run
```

### Once Published to npm

```bash
npx create-nextbirz@latest my-project
```

---

## Post-Generation CLI Commands

```bash
# Code generation (respects architecture, ORM, validation, auth, and testing stack)
nextbirz generate module users
nextbirz generate component UserCard --client
nextbirz generate hook useUsers
nextbirz generate service UserService
nextbirz generate schema UserSchema
nextbirz generate page dashboard
nextbirz generate api users
nextbirz generate test UserService

# Configuration management
nextbirz config
nextbirz config list
nextbirz config validate

# Architecture presets
nextbirz architecture list
nextbirz architecture info feature-based
nextbirz architecture create my-custom-preset
nextbirz architecture validate .nextbirz/architectures/my-custom-preset.architecture.json

# Maintenance & diagnostics
nextbirz doctor
nextbirz update
nextbirz info
```

---

## Built-in Security & UX Defaults

- **CLI Safety**: Strict validation for project, module, route, and custom architecture names; path-traversal protection across generators and the virtual file system; allowlisted package manager execution with array arguments (`shell: false`); and interactive confirmation before overwriting existing files.
- **Generated App Hardening**: Content Security Policy (CSP), HSTS, and security headers in `next.config`; `.env*` secrets excluded in `.gitignore` (keeping `.env.example`); environment validation with production assertions; input validation in Route Handlers and Server Actions; server-side `requireAuth()` / `requireRole()` guards inside handlers and actions (never relying solely on `proxy.ts` / `middleware.ts`); and rate limiting on authentication endpoints.
- **Modern Starter UI**: Responsive Light/Dark mode toggle with no-flash pre-hydration theme loading across Tailwind CSS v4, shadcn/ui, CSS Modules, and Sass.

See [SECURITY.md](./SECURITY.md) for vulnerability reporting and security policy details.

---

## Supported Technology Matrix

| Domain | Supported Options |
| :--- | :--- |
| **Next.js Releases** | Next.js 16 (`16.5.3` with `proxy.ts` & ESLint 9 flat config), Next.js 15 (`15.5.31` with `middleware.ts`) |
| **Architecture Presets** | Standard, Feature-Based, Clean Architecture, Modular Monolith, Custom |
| **Databases** | PostgreSQL, MySQL, MariaDB, SQLite, MongoDB, Microsoft SQL Server, None |
| **ORMs & Drivers** | Prisma ORM (v7 `prisma.config.ts` + driver adapters), Drizzle ORM, TypeORM, Mongoose, Native Driver |
| **Authentication** | Better Auth, Auth.js (NextAuth v5), Clerk, Supabase Auth, Custom JWT Sessions, None |
| **Styling** | Tailwind CSS v4 (`@tailwindcss/postcss`), CSS Modules, Sass/SCSS, Styled Components, Emotion, Vanilla Extract |
| **UI Libraries** | shadcn/ui, Radix UI Themes, Mantine, Material UI (MUI), Chakra UI, None |
| **State Management** | Client: Zustand, Redux Toolkit, Jotai, React Context · Server: TanStack Query, SWR |
| **Forms & Validation** | React Hook Form, TanStack Form, Native · Zod, Valibot, Yup |
| **API & Clients** | Route Handlers, Server Actions, tRPC v11, REST Client, GraphQL Client, External Backend · Fetch, Axios |
| **Testing** | Unit: Vitest, Jest · E2E: Playwright, Cypress · React Testing Library |
| **Logging & Monitoring** | Pino, Winston, Console · Sentry, OpenTelemetry |
| **Developer Tools** | Docker & Compose, Husky, lint-staged, Commitlint, GitHub Actions CI, Dependabot, Changesets, Storybook, Bundle Analyzer, Env Validation, OpenAPI, Security Headers |

---

## Monorepo Architecture

```text
NextBirz/
├── apps/
│   └── docs/                    # Next.js 16 documentation site
├── packages/
│   ├── config/                  # @nextbirz/config
│   ├── compatibility/           # @nextbirz/compatibility
│   ├── architecture/            # @nextbirz/architecture
│   ├── templates/               # @nextbirz/templates
│   ├── integrations/            # @nextbirz/integrations
│   ├── core/                    # @nextbirz/core
│   ├── generators/              # @nextbirz/generators
│   ├── cli/                     # nextbirz
│   └── create-nextbirz/         # create-nextbirz
├── examples/
│   ├── basic-nextjs/
│   ├── feature-based/
│   ├── clean-architecture/
│   └── modular-monolith/
├── scripts/
└── tests/
```

---

## Development

```bash
pnpm install
pnpm -r run build
pnpm -r run typecheck
pnpm test
node scripts/generate-examples.mjs
```

Start the local documentation site:

```bash
pnpm --filter @nextbirz/docs dev
```

## License

MIT — see [LICENSE](./LICENSE).
