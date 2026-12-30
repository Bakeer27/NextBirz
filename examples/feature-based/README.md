# feature-based-example

Feature-Based Next.js 16 + Prisma 7 + Better Auth + shadcn/ui + Zustand + TanStack Query

Generated with **NextBirz** using the **Feature-Based Architecture** preset.

## Stack Overview

- **Next.js**: v16 (App Router, React Server Components)
- **Language**: typescript
- **Architecture**: feature-based (`src/app`)
- **Database / ORM**: postgresql / prisma
- **Authentication**: better-auth
- **Styling / UI**: tailwind / shadcn
- **State**: client=zustand, server=tanstack-query
- **Forms / Validation**: react-hook-form / zod
- **API**: route-handlers, server-actions (client: fetch)
- **Testing**: unit=vitest, e2e=playwright

## Getting Started

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

## Next Steps

- Run `npx prisma generate` and `npx prisma migrate dev --name init` to initialize your database.
- Run `npx @better-auth/cli generate` to generate Better Auth database tables.

## Available Scripts

| Command | Script |
| :--- | :--- |
| `pnpm dev` | `next dev` |
| `pnpm build` | `next build` |
| `pnpm start` | `next start` |
| `pnpm db:generate` | `prisma generate` |
| `pnpm db:migrate` | `prisma migrate dev` |
| `pnpm db:push` | `prisma db push` |
| `pnpm db:studio` | `prisma studio` |
| `pnpm test` | `vitest run` |
| `pnpm test:watch` | `vitest` |
| `pnpm test:e2e` | `playwright test` |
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
