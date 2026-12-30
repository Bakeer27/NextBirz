import type { NextBirzConfig } from "@nextbirz/config";
import { toImportPath, type ResolvedPaths } from "@nextbirz/architecture";
import { createEmptyContribution, type IntegrationContribution } from "./types.js";

export function contributeStylingAndUi(
  config: NextBirzConfig,
  resolved: ResolvedPaths,
): IntegrationContribution {
  const out = createEmptyContribution();
  const { framework, componentLibrary } = config.styling;
  const isTs = config.project.language === "typescript";
  const ext = resolved.ext;
  const jsxExt = resolved.jsxExt;
  const appDir = resolved.dirs.app;
  const providersDir = resolved.dirs.providers;
  const providersImport = toImportPath(resolved, resolved.importDirs.providers);

  // === Styling Framework ===
  if (framework === "tailwind") {
    out.devDependencies["tailwindcss"] = "^4.1.0";
    out.devDependencies["@tailwindcss/postcss"] = "^4.1.0";
    out.devDependencies["postcss"] = "^8.5.3";

    out.files["postcss.config.mjs"] = `const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};

export default config;
`;

    if (componentLibrary === "shadcn") {
      out.files[`${appDir}/globals.css`] = `@import "tailwindcss";
@custom-variant dark (&:where(.dark, .dark *));

:root {
  --background: #ffffff;
  --foreground: #09090b;
  --card: #ffffff;
  --card-foreground: #09090b;
  --primary: #18181b;
  --primary-foreground: #fafafa;
  --secondary: #f4f4f5;
  --secondary-foreground: #18181b;
  --muted: #f4f4f5;
  --muted-foreground: #71717a;
  --accent: #f4f4f5;
  --accent-foreground: #18181b;
  --border: #e4e4e7;
  --ring: #18181b;
  --radius: 0.75rem;
}

.dark {
  --background: #09090b;
  --foreground: #fafafa;
  --card: #111114;
  --card-foreground: #fafafa;
  --primary: #fafafa;
  --primary-foreground: #09090b;
  --secondary: #1c1c21;
  --secondary-foreground: #fafafa;
  --muted: #18181b;
  --muted-foreground: #a1a1aa;
  --accent: #1c1c21;
  --accent-foreground: #fafafa;
  --border: #27272a;
  --ring: #d4d4d8;
}

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-border: var(--border);
  --color-ring: var(--ring);
  --radius-md: var(--radius);
}

* {
  border-color: var(--border);
}

body {
  background-color: var(--background);
  color: var(--foreground);
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  -webkit-font-smoothing: antialiased;
}
`;
    } else {
      out.files[`${appDir}/globals.css`] = `@import "tailwindcss";
@custom-variant dark (&:where(.dark, .dark *));

:root {
  --background: #ffffff;
  --foreground: #09090b;
  --card: #ffffff;
  --muted: #f4f4f5;
  --muted-foreground: #71717a;
  --border: #e4e4e7;
}

.dark {
  --background: #09090b;
  --foreground: #fafafa;
  --card: #111114;
  --muted: #18181b;
  --muted-foreground: #a1a1aa;
  --border: #27272a;
}

body {
  background-color: var(--background);
  color: var(--foreground);
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  -webkit-font-smoothing: antialiased;
}
`;
    }
    out.globalStyleImports.push("./globals.css");
  } else if (framework === "css-modules") {
    out.files[`${appDir}/globals.css`] = `:root {
  --bg: #fafafa;
  --surface: #ffffff;
  --fg: #09090b;
  --muted: #52525b;
  --border: #e4e4e7;
  --accent: #2563eb;
  --accent-soft: #eff6ff;
}

.dark {
  --bg: #09090b;
  --surface: #111114;
  --fg: #fafafa;
  --muted: #a1a1aa;
  --border: #27272a;
  --accent: #60a5fa;
  --accent-soft: rgba(59, 130, 246, 0.14);
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, sans-serif;
  line-height: 1.6;
  color: var(--fg);
  background: var(--bg);
  -webkit-font-smoothing: antialiased;
}
`;
    out.files[`${appDir}/page.module.css`] = `.page {
  min-height: 100vh;
  background: radial-gradient(circle at top center, var(--accent-soft), transparent 48%), var(--bg);
}

.header {
  max-width: 1040px;
  margin: 0 auto;
  padding: 1.25rem 1.5rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid var(--border);
}

.brand {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  font-weight: 700;
  font-size: 0.95rem;
}

.brandDot {
  width: 10px;
  height: 10px;
  border-radius: 999px;
  background: var(--accent);
}

.main {
  max-width: 1040px;
  margin: 0 auto;
  padding: 4rem 1.5rem 5rem;
}

.badge {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.35rem 0.85rem;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--muted);
  font-size: 0.78rem;
  font-weight: 600;
}

.title {
  margin-top: 1.25rem;
  font-size: clamp(2.25rem, 5vw, 3.5rem);
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1.1;
}

.subtitle {
  margin-top: 1rem;
  max-width: 620px;
  color: var(--muted);
  font-size: 1.05rem;
}

.actions {
  margin-top: 2rem;
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.primaryBtn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.7rem 1.3rem;
  border-radius: 0.65rem;
  background: var(--fg);
  color: var(--bg);
  text-decoration: none;
  font-size: 0.9rem;
  font-weight: 600;
}

.secondaryBtn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.7rem 1.3rem;
  border-radius: 0.65rem;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--fg);
  text-decoration: none;
  font-size: 0.9rem;
  font-weight: 600;
}

.sectionTitle {
  margin-top: 3.5rem;
  margin-bottom: 1rem;
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 1rem;
}

.card {
  border-radius: 0.9rem;
  border: 1px solid var(--border);
  background: var(--surface);
  padding: 1.25rem;
}

.cardLabel {
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--muted);
}

.cardValue {
  margin-top: 0.45rem;
  font-size: 1rem;
  font-weight: 700;
}

.cardMeta {
  margin-top: 0.25rem;
  font-size: 0.82rem;
  color: var(--muted);
}

.terminal {
  margin-top: 2.5rem;
  border-radius: 0.9rem;
  border: 1px solid var(--border);
  background: #0f172a;
  color: #e2e8f0;
  padding: 1.25rem 1.5rem;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.85rem;
  line-height: 1.8;
  overflow-x: auto;
}
`;
    out.globalStyleImports.push("./globals.css");
  } else if (framework === "sass") {
    out.devDependencies["sass"] = "^1.86.0";
    out.files[`${appDir}/globals.scss`] = `$font-stack: Inter, ui-sans-serif, system-ui, -apple-system, sans-serif;

:root {
  --bg: #fafafa;
  --surface: #ffffff;
  --fg: #09090b;
  --muted: #52525b;
  --border: #e4e4e7;
  --accent: #2563eb;
  --accent-soft: #eff6ff;
}

.dark {
  --bg: #09090b;
  --surface: #111114;
  --fg: #fafafa;
  --muted: #a1a1aa;
  --border: #27272a;
  --accent: #60a5fa;
  --accent-soft: rgba(59, 130, 246, 0.14);
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: $font-stack;
  line-height: 1.6;
  color: var(--fg);
  background: var(--bg);
}
`;
    out.files[`${appDir}/page.module.scss`] = `.page {
  min-height: 100vh;
  background: radial-gradient(circle at top center, var(--accent-soft), transparent 48%), var(--bg);
}

.header {
  max-width: 1040px;
  margin: 0 auto;
  padding: 1.25rem 1.5rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid var(--border);
}

.brand {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  font-weight: 700;
}

.brandDot {
  width: 10px;
  height: 10px;
  border-radius: 999px;
  background: var(--accent);
}

.main {
  max-width: 1040px;
  margin: 0 auto;
  padding: 4rem 1.5rem 5rem;
}

.badge {
  display: inline-flex;
  padding: 0.35rem 0.85rem;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--muted);
  font-size: 0.78rem;
  font-weight: 600;
}

.title {
  margin-top: 1.25rem;
  font-size: clamp(2.25rem, 5vw, 3.5rem);
  font-weight: 800;
  letter-spacing: -0.03em;
}

.subtitle {
  margin-top: 1rem;
  max-width: 620px;
  color: var(--muted);
}

.actions {
  margin-top: 2rem;
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.primaryBtn {
  padding: 0.7rem 1.3rem;
  border-radius: 0.65rem;
  background: var(--fg);
  color: var(--bg);
  text-decoration: none;
  font-weight: 600;
}

.secondaryBtn {
  padding: 0.7rem 1.3rem;
  border-radius: 0.65rem;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--fg);
  text-decoration: none;
  font-weight: 600;
}

.sectionTitle {
  margin-top: 3.5rem;
  margin-bottom: 1rem;
  font-size: 0.78rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--muted);
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 1rem;
}

.card {
  border-radius: 0.9rem;
  border: 1px solid var(--border);
  background: var(--surface);
  padding: 1.25rem;
}

.cardLabel {
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  color: var(--muted);
}

.cardValue {
  margin-top: 0.45rem;
  font-size: 1rem;
  font-weight: 700;
}

.cardMeta {
  margin-top: 0.25rem;
  font-size: 0.82rem;
  color: var(--muted);
}

.terminal {
  margin-top: 2.5rem;
  border-radius: 0.9rem;
  background: #0f172a;
  color: #e2e8f0;
  padding: 1.25rem 1.5rem;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.85rem;
  line-height: 1.8;
}
`;
    out.globalStyleImports.push("./globals.scss");
  } else if (framework === "styled-components") {
    out.dependencies["styled-components"] = "^6.1.16";
    out.styledComponents = true;
    out.files[`${providersDir}/styled-registry.${jsxExt}`] = `"use client";

import React, { useState } from "react";
import { useServerInsertedHTML } from "next/navigation";
import { ServerStyleSheet, StyleSheetManager } from "styled-components";

export function StyledComponentsRegistry({ children }${isTs ? ": { children: React.ReactNode }" : ""}) {
  const [styledComponentsStyleSheet] = useState(() => new ServerStyleSheet());

  useServerInsertedHTML(() => {
    const styles = styledComponentsStyleSheet.getStyleElement();
    styledComponentsStyleSheet.instance.clearTag();
    return <>{styles}</>;
  });

  if (typeof window !== "undefined") return <>{children}</>;

  return (
    <StyleSheetManager sheet={styledComponentsStyleSheet.instance}>
      {children}
    </StyleSheetManager>
  );
}
`;
    out.layoutProviders.push({
      importName: "StyledComponentsRegistry",
      importPath: `${providersImport}/styled-registry`,
      wrapOrder: 10,
    });
  } else if (framework === "emotion") {
    out.dependencies["@emotion/react"] = "^11.14.0";
    out.dependencies["@emotion/styled"] = "^11.14.0";
    out.dependencies["@emotion/cache"] = "^11.14.0";
    out.files[`${providersDir}/emotion-registry.${jsxExt}`] = `"use client";

import React, { useState } from "react";
import createCache from "@emotion/cache";
import { CacheProvider } from "@emotion/react";
import { useServerInsertedHTML } from "next/navigation";

export function EmotionRegistry({ children }${isTs ? ": { children: React.ReactNode }" : ""}) {
  const [cache] = useState(() => {
    const c = createCache({ key: "css" });
    c.compat = true;
    return c;
  });

  useServerInsertedHTML(() => (
    <style
      data-emotion={\`\${cache.key} \${Object.keys(cache.inserted).join(" ")}\`}
      dangerouslySetInnerHTML={{ __html: Object.values(cache.inserted).join(" ") }}
    />
  ));

  return <CacheProvider value={cache}>{children}</CacheProvider>;
}
`;
    out.layoutProviders.push({
      importName: "EmotionRegistry",
      importPath: `${providersImport}/emotion-registry`,
      wrapOrder: 10,
    });
  } else if (framework === "vanilla-extract") {
    out.dependencies["@vanilla-extract/css"] = "^1.17.1";
    out.devDependencies["@vanilla-extract/next-plugin"] = "^2.4.12";
    out.vanillaExtract = true;
    out.files[`${appDir}/styles.css.${ext}`] = `import { style } from "@vanilla-extract/css";

export const container = style({
  maxWidth: "760px",
  margin: "4rem auto",
  padding: "2rem",
});
`;
  }

  // === Component Library ===
  if (componentLibrary === "shadcn") {
    out.dependencies["class-variance-authority"] = "^0.7.1";
    out.dependencies["clsx"] = "^2.1.1";
    out.dependencies["tailwind-merge"] = "^3.0.2";
    out.dependencies["lucide-react"] = "^0.483.0";
    out.dependencies["@radix-ui/react-slot"] = "^1.1.2";

    const utilsImport = toImportPath(resolved, resolved.importDirs.utils);
    const uiDir = resolved.dirs.ui;

    out.files["components.json"] = JSON.stringify(
      {
        $schema: "https://ui.shadcn.com/schema.json",
        style: "new-york",
        rsc: config.project.rsc,
        tsx: isTs,
        tailwind: {
          config: "",
          css: `${appDir}/globals.css`,
          baseColor: "neutral",
          cssVariables: true,
        },
        aliases: {
          components: toImportPath(resolved, resolved.importDirs.components),
          utils: `${utilsImport}/cn`,
          ui: toImportPath(resolved, resolved.importDirs.ui),
          lib: toImportPath(resolved, resolved.importDirs.lib),
          hooks: toImportPath(resolved, resolved.importDirs.hooks),
        },
      },
      null,
      2,
    ) + "\n";

    out.files[`${resolved.dirs.utils}/cn.${ext}`] = isTs
      ? `import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
`
      : `import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}
`;

    out.files[`${uiDir}/button.${jsxExt}`] = isTs
      ? `import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "${utilsImport}/cn";

const buttonVariants = cva(
  "inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:opacity-90",
        outline: "border border-border bg-background hover:bg-muted",
        ghost: "hover:bg-muted",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 px-3",
        lg: "h-11 px-8",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(buttonVariants({ variant, size, className }))} {...props} />;
}
`
      : `import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { cn } from "${utilsImport}/cn";

const buttonVariants = cva(
  "inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:opacity-90",
        outline: "border border-border bg-background hover:bg-muted",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 px-3",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export function Button({ className, variant, size, asChild = false, ...props }) {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(buttonVariants({ variant, size, className }))} {...props} />;
}
`;
  } else if (componentLibrary === "radix") {
    out.dependencies["@radix-ui/themes"] = "^3.2.1";
    out.globalStyleImports.push("@radix-ui/themes/styles.css");
    out.files[`${providersDir}/ui-provider.${jsxExt}`] = `"use client";

import { Theme } from "@radix-ui/themes";

export function UIProvider({ children }${isTs ? ": { children: React.ReactNode }" : ""}) {
  return <Theme>{children}</Theme>;
}
`;
    out.layoutProviders.push({
      importName: "UIProvider",
      importPath: `${providersImport}/ui-provider`,
      wrapOrder: 20,
    });
  } else if (componentLibrary === "mantine") {
    out.dependencies["@mantine/core"] = "^7.17.3";
    out.dependencies["@mantine/hooks"] = "^7.17.3";
    out.globalStyleImports.push("@mantine/core/styles.css");
    out.files[`${providersDir}/ui-provider.${jsxExt}`] = `"use client";

import { MantineProvider } from "@mantine/core";

export function UIProvider({ children }${isTs ? ": { children: React.ReactNode }" : ""}) {
  return <MantineProvider>{children}</MantineProvider>;
}
`;
    out.layoutProviders.push({
      importName: "UIProvider",
      importPath: `${providersImport}/ui-provider`,
      wrapOrder: 20,
    });
  } else if (componentLibrary === "mui") {
    out.dependencies["@mui/material"] = "^6.4.8";
    out.dependencies["@mui/material-nextjs"] = "^6.4.8";
    out.dependencies["@emotion/react"] = "^11.14.0";
    out.dependencies["@emotion/styled"] = "^11.14.0";
    out.dependencies["@emotion/cache"] = "^11.14.0";
    out.files[`${providersDir}/ui-provider.${jsxExt}`] = `"use client";

import { AppRouterCacheProvider } from "@mui/material-nextjs/v15-appRouter";
import CssBaseline from "@mui/material/CssBaseline";

export function UIProvider({ children }${isTs ? ": { children: React.ReactNode }" : ""}) {
  return (
    <AppRouterCacheProvider>
      <CssBaseline />
      {children}
    </AppRouterCacheProvider>
  );
}
`;
    out.layoutProviders.push({
      importName: "UIProvider",
      importPath: `${providersImport}/ui-provider`,
      wrapOrder: 20,
    });
  } else if (componentLibrary === "chakra") {
    out.dependencies["@chakra-ui/react"] = "^3.15.0";
    out.dependencies["@emotion/react"] = "^11.14.0";
    out.files[`${providersDir}/ui-provider.${jsxExt}`] = `"use client";

import { ChakraProvider, defaultSystem } from "@chakra-ui/react";

export function UIProvider({ children }${isTs ? ": { children: React.ReactNode }" : ""}) {
  return <ChakraProvider value={defaultSystem}>{children}</ChakraProvider>;
}
`;
    out.layoutProviders.push({
      importName: "UIProvider",
      importPath: `${providersImport}/ui-provider`,
      wrapOrder: 20,
    });
  }

  return out;
}
