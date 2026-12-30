import { ThemeToggle } from "@/components/shared/theme-toggle";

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
            <span className="text-sm font-semibold tracking-tight">feature-based-example</span>
          </div>
          <nav className="flex items-center gap-2.5 text-xs font-medium text-zinc-600 dark:text-zinc-400">
            <span className="hidden rounded-full border border-zinc-200 bg-zinc-100/80 px-2.5 py-1 sm:inline-block dark:border-zinc-800 dark:bg-zinc-900">
              Next.js 16 · feature-based
            </span>
            <ThemeToggle />
            <a
              href="/dashboard"
              className="rounded-lg bg-zinc-900 px-3 py-1.5 text-white transition hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              Dashboard
            </a>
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
            feature-based-example
          </h1>

          <p className="mt-4 text-base leading-relaxed text-zinc-600 sm:text-lg dark:text-zinc-400">
            Feature-Based Next.js 16 + Prisma 7 + Better Auth + shadcn/ui + Zustand + TanStack Query
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a
              href="/dashboard"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              Open Protected Dashboard
              <span aria-hidden="true">&rarr;</span>
            </a>
            <a
              href="/api/health"
              className="inline-flex items-center justify-center rounded-xl border border-zinc-200 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-900 transition hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
            >
              Check /api/health
            </a>
          </div>
        </section>

        <section className="mt-14">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
              Configured Architecture &amp; Stack
            </h2>
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              Source root: <code className="font-mono text-zinc-800 dark:text-zinc-200">src/app</code>
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <article className="group rounded-2xl border border-zinc-200/80 bg-white/80 p-5 shadow-xs backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900/70 dark:hover:border-zinc-700">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Framework
            </p>
            <p className="mt-2 text-base font-semibold text-zinc-900 dark:text-zinc-50">
              Next.js 16
            </p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              App Router · React Server Components
            </p>
          </article>
          <article className="group rounded-2xl border border-zinc-200/80 bg-white/80 p-5 shadow-xs backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900/70 dark:hover:border-zinc-700">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Architecture
            </p>
            <p className="mt-2 text-base font-semibold text-zinc-900 dark:text-zinc-50">
              Feature-Based
            </p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Preset: feature-based · src/app
            </p>
          </article>
          <article className="group rounded-2xl border border-zinc-200/80 bg-white/80 p-5 shadow-xs backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900/70 dark:hover:border-zinc-700">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Styling & UI
            </p>
            <p className="mt-2 text-base font-semibold text-zinc-900 dark:text-zinc-50">
              tailwind + shadcn
            </p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Strict TypeScript
            </p>
          </article>
          <article className="group rounded-2xl border border-zinc-200/80 bg-white/80 p-5 shadow-xs backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900/70 dark:hover:border-zinc-700">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Database & ORM
            </p>
            <p className="mt-2 text-base font-semibold text-zinc-900 dark:text-zinc-50">
              postgresql (prisma)
            </p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Layer: src/lib/db
            </p>
          </article>
          <article className="group rounded-2xl border border-zinc-200/80 bg-white/80 p-5 shadow-xs backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900/70 dark:hover:border-zinc-700">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Authentication
            </p>
            <p className="mt-2 text-base font-semibold text-zinc-900 dark:text-zinc-50">
              better-auth
            </p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Boundary: src/proxy.ts
            </p>
          </article>
          <article className="group rounded-2xl border border-zinc-200/80 bg-white/80 p-5 shadow-xs backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900/70 dark:hover:border-zinc-700">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              State & Testing
            </p>
            <p className="mt-2 text-base font-semibold text-zinc-900 dark:text-zinc-50">
              zustand · tanstack-query
            </p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Tests: vitest + playwright
            </p>
          </article>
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
        <div className="mx-auto flex max-w-5xl flex-col gap-3 px-6 pt-6 pb-10 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between dark:text-zinc-400">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-semibold text-zinc-900 dark:text-zinc-100">NextBirz</span>
            <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-700">·</span>
            <span>Feature-Based Architecture</span>
            <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-700">·</span>
            <code className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
              nextbirz.config.ts
            </code>
          </div>
          <p className="text-zinc-400 dark:text-zinc-500">
            Next.js 16 · TypeScript
          </p>
        </div>
      </footer>
    </div>
  );
}
