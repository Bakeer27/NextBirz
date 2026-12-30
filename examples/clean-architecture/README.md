# clean-architecture-example

Clean Architecture Next.js 16 + SQLite + Drizzle ORM + Auth.js + CSS Modules

Generated with **NextBirz** using the **Clean Architecture** preset.

## Stack Overview

- **Next.js**: v16 (App Router, React Server Components)
- **Language**: typescript
- **Architecture**: clean-architecture (`src/app`)
- **Database / ORM**: sqlite / drizzle
- **Authentication**: authjs
- **Styling / UI**: css-modules / radix
- **State**: client=redux-toolkit, server=none
- **Forms / Validation**: native / zod
- **API**: route-handlers (client: fetch)
- **Testing**: unit=vitest, e2e=none

## Getting Started

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

## Next Steps

- Run `db:generate` and `db:migrate` to apply Drizzle migrations.

## Available Scripts

| Command | Script |
| :--- | :--- |
| `pnpm dev` | `next dev` |
| `pnpm build` | `next build` |
| `pnpm start` | `next start` |
| `pnpm db:generate` | `drizzle-kit generate` |
| `pnpm db:migrate` | `drizzle-kit migrate` |
| `pnpm db:push` | `drizzle-kit push` |
| `pnpm db:studio` | `drizzle-kit studio` |
| `pnpm test` | `vitest run` |
| `pnpm test:watch` | `vitest` |
| `pnpm lint` | `eslint .` |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm format` | `prettier --write "**/*.{ts,tsx,js,jsx,mjs,json,css,md}"` |

## Code Generation

Extend this project while keeping full architectural consistency:

```bash
npx nextbirz generate module users
npx nextbirz generate component UserCard
npx nextbirz generate service UserService
npx nextbirz generate api users
npx nextbirz doctor
```
