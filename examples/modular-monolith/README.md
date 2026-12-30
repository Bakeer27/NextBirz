# modular-monolith-example

Modular Monolith Next.js 16 + MongoDB + Mongoose + Clerk + tRPC + Pino

Generated with **NextBirz** using the **Modular Monolith Architecture** preset.

## Stack Overview

- **Next.js**: v16 (App Router, React Server Components)
- **Language**: typescript
- **Architecture**: modular-monolith (`src/app`)
- **Database / ORM**: mongodb / mongoose
- **Authentication**: clerk
- **Styling / UI**: tailwind / none
- **State**: client=jotai, server=tanstack-query
- **Forms / Validation**: tanstack-form / zod
- **API**: route-handlers, trpc (client: axios)
- **Testing**: unit=vitest, e2e=none

## Getting Started

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

## Available Scripts

| Command | Script |
| :--- | :--- |
| `pnpm dev` | `next dev` |
| `pnpm build` | `next build` |
| `pnpm start` | `next start` |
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
