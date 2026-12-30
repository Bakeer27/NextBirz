import styles from "./page.module.css";

import { ThemeToggle } from "@/presentation/components/shared/theme-toggle";

export default function HomePage() {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.brand}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/nextbirz-logo.svg"
            alt="NextBirz logo"
            width={28}
            height={28}
            style={{ borderRadius: "0.45rem" }}
          />
          <span>clean-architecture-example</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <span>Next.js 16 · clean-architecture</span>
          <ThemeToggle />
        </div>
      </header>

      <main className={styles.main}>
        <span className={styles.badge}>Scaffolded with NextBirz</span>
        <h1 className={styles.title}>clean-architecture-example</h1>
        <p className={styles.subtitle}>Clean Architecture Next.js 16 + SQLite + Drizzle ORM + Auth.js + CSS Modules</p>

        <div className={styles.actions}>
          <a href="/dashboard" className={styles.primaryBtn}>Open Protected Dashboard &rarr;</a>
          <a href="/api/health" className={styles.secondaryBtn}>Check /api/health</a>
        </div>

        <h2 className={styles.sectionTitle}>Configured Architecture &amp; Stack</h2>
        <div className={styles.grid}>
          <article className={styles.card}>
            <p className={styles.cardLabel}>Framework</p>
            <p className={styles.cardValue}>Next.js 16</p>
            <p className={styles.cardMeta}>App Router · React Server Components</p>
          </article>
          <article className={styles.card}>
            <p className={styles.cardLabel}>Architecture</p>
            <p className={styles.cardValue}>Clean</p>
            <p className={styles.cardMeta}>Preset: clean-architecture · src/app</p>
          </article>
          <article className={styles.card}>
            <p className={styles.cardLabel}>Styling & UI</p>
            <p className={styles.cardValue}>css-modules + radix</p>
            <p className={styles.cardMeta}>Strict TypeScript</p>
          </article>
          <article className={styles.card}>
            <p className={styles.cardLabel}>Database & ORM</p>
            <p className={styles.cardValue}>sqlite (drizzle)</p>
            <p className={styles.cardMeta}>Layer: src/infrastructure/database</p>
          </article>
          <article className={styles.card}>
            <p className={styles.cardLabel}>Authentication</p>
            <p className={styles.cardValue}>authjs</p>
            <p className={styles.cardMeta}>Boundary: src/proxy.ts</p>
          </article>
          <article className={styles.card}>
            <p className={styles.cardLabel}>State & Testing</p>
            <p className={styles.cardValue}>redux-toolkit</p>
            <p className={styles.cardMeta}>Tests: vitest</p>
          </article>
        </div>

        <pre className={styles.terminal}>{`$ nextbirz generate module users
$ nextbirz generate api products
$ nextbirz doctor`}</pre>
      </main>
    </div>
  );
}
