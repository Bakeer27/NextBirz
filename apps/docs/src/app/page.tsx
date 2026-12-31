import { listArchitecturePresets } from "@nextbirz/architecture";
import { listIntegrations } from "@nextbirz/compatibility";
import { DocsThemeToggle } from "./theme-toggle";

export default function DocsHomePage() {
  const presets = listArchitecturePresets();
  const integrations = listIntegrations();

  const grouped = integrations.reduce<Record<string, typeof integrations>>((acc, item) => {
    const list = acc[item.category] ?? [];
    list.push(item);
    acc[item.category] = list;
    return acc;
  }, {});

  return (
    <div style={{ minHeight: "100vh" }}>
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 20,
          backdropFilter: "blur(12px)",
          borderBottom: "1px solid var(--border)",
          background: "color-mix(in srgb, var(--surface) 78%, transparent)",
        }}
      >
        <div
          style={{
            maxWidth: 1080,
            margin: "0 auto",
            padding: "0.95rem 1.5rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
            <img
              src="/logo.svg"
              alt="NextBirz logo"
              width={32}
              height={32}
              style={{ borderRadius: 8 }}
            />
            <strong style={{ fontSize: "0.95rem", letterSpacing: "-0.01em" }}>NextBirz</strong>
          </div>
          <nav style={{ display: "flex", alignItems: "center", gap: "1.25rem", fontSize: "0.85rem", color: "var(--muted)" }}>
            <a href="/docs" style={{ color: "inherit", textDecoration: "none", fontWeight: 600 }}>
              Documentation
            </a>
            <a href="/studio" style={{ color: "var(--fg)", textDecoration: "none", fontWeight: 700 }}>
              Visual Studio
            </a>
            <a href="#architectures" style={{ color: "inherit", textDecoration: "none" }}>
              Architectures
            </a>
            <a href="#integrations" style={{ color: "inherit", textDecoration: "none" }}>
              Integrations
            </a>
            <DocsThemeToggle />
          </nav>
        </div>
      </header>

      <main style={{ maxWidth: 1080, margin: "0 auto", padding: "4.5rem 1.5rem 6rem" }}>
        <section style={{ maxWidth: 720 }}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.5rem",
              padding: "0.35rem 0.85rem",
              borderRadius: 999,
              border: "1px solid var(--border)",
              background: "var(--surface)",
              fontSize: "0.78rem",
              fontWeight: 600,
              color: "var(--muted)",
            }}
          >
            Next.js 16 &amp; 15 Architecture Framework
          </span>

          <h1
            style={{
              fontSize: "clamp(2.4rem, 5vw, 3.6rem)",
              fontWeight: 800,
              letterSpacing: "-0.035em",
              lineHeight: 1.08,
              marginTop: "1.25rem",
            }}
          >
            Choose your stack. Keep clean architecture at scale.
          </h1>

          <p style={{ color: "var(--muted)", marginTop: "1rem", fontSize: "1.08rem" }}>
            NextBirz scaffolds production-ready Next.js applications with verified technology
            compatibility, configurable folder topologies, and stack-aware code generators.
          </p>

          <div style={{ marginTop: "1.75rem", display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
            <a
              href="/studio"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.5rem",
                padding: "0.75rem 1.35rem",
                borderRadius: "0.75rem",
                background: "var(--fg)",
                color: "var(--bg)",
                textDecoration: "none",
                fontWeight: 700,
                fontSize: "0.92rem",
              }}
            >
              Open Visual Project Studio &rarr;
            </a>
            <a
              href="/docs"
              style={{
                display: "inline-flex",
                alignItems: "center",
                padding: "0.75rem 1.35rem",
                borderRadius: "0.75rem",
                border: "1px solid var(--border)",
                background: "var(--surface)",
                color: "var(--fg)",
                textDecoration: "none",
                fontWeight: 600,
                fontSize: "0.92rem",
              }}
            >
              Read Documentation
            </a>
          </div>
        </section>

        <section id="quickstart" style={{ marginTop: "3rem" }}>
          <pre>{`$ npx create-nextbirz@latest my-project
$ cd my-project
$ nextbirz generate module users
$ nextbirz doctor`}</pre>
        </section>

        <section id="architectures" style={{ marginTop: "4.5rem" }}>
          <h2 style={{ fontSize: "1.5rem", fontWeight: 700, letterSpacing: "-0.02em" }}>
            Architecture Presets ({presets.length})
          </h2>
          <p style={{ color: "var(--muted)", marginTop: "0.35rem", marginBottom: "1.5rem" }}>
            Every preset is configuration-driven via <code>nextbirz.config.ts</code> and supports
            custom directory overrides.
          </p>
          <div
            style={{
              display: "grid",
              gap: "1rem",
              gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
            }}
          >
            {presets.map((preset) => (
              <article
                key={preset.id}
                style={{
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  borderRadius: "1rem",
                  padding: "1.4rem",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <h3 style={{ fontSize: "1.05rem", fontWeight: 700 }}>{preset.name}</h3>
                  <code
                    style={{
                      fontSize: "0.75rem",
                      padding: "0.15rem 0.5rem",
                      borderRadius: 6,
                      border: "1px solid var(--border)",
                      color: "var(--muted)",
                    }}
                  >
                    {preset.id}
                  </code>
                </div>
                <p style={{ fontSize: "0.9rem", color: "var(--muted)", marginTop: "0.6rem" }}>
                  {preset.summary}
                </p>
                <p style={{ fontSize: "0.78rem", color: "var(--muted)", marginTop: "0.9rem" }}>
                  App root: <code>{preset.directories.app}</code> · DB: <code>{preset.directories.db}</code>
                </p>
              </article>
            ))}
          </div>
        </section>

        <section id="integrations" style={{ marginTop: "4.5rem" }}>
          <h2 style={{ fontSize: "1.5rem", fontWeight: 700, letterSpacing: "-0.02em" }}>
            Compatibility Registry ({integrations.length} Integrations)
          </h2>
          <p style={{ color: "var(--muted)", marginTop: "0.35rem", marginBottom: "1.5rem" }}>
            Validated before a single file is generated so incompatible combinations are caught early.
          </p>

          <div style={{ display: "grid", gap: "1.25rem" }}>
            {Object.entries(grouped).map(([category, items]) => (
              <div
                key={category}
                style={{
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  borderRadius: "1rem",
                  padding: "1.25rem",
                }}
              >
                <h3
                  style={{
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                    color: "var(--muted)",
                    marginBottom: "0.85rem",
                  }}
                >
                  {category}
                </h3>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.55rem" }}>
                  {items.map((item) => (
                    <span
                      key={item.id}
                      style={{
                        fontSize: "0.84rem",
                        fontWeight: 500,
                        padding: "0.35rem 0.75rem",
                        borderRadius: 999,
                        border: "1px solid var(--border)",
                      }}
                    >
                      {item.name}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
