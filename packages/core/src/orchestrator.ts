import {
  normalizeConfig,
  serializeConfigFile,
  type NextBirzConfig,
  type ShorthandNextBirzConfig,
} from "@nextbirz/config";
import {
  NEXT_VERSION_MAP,
  validateCompatibility,
  type CompatibilityReport,
} from "@nextbirz/compatibility";
import { resolveArchitecturePaths, type ResolvedPaths } from "@nextbirz/architecture";
import {
  renderEnvValidation,
  renderEslintConfig,
  renderGitignore,
  renderHomePage,
  renderNextBirzLogoSvg,
  renderNextConfig,
  renderPrettierConfig,
  renderProjectReadme,
  renderRootLayout,
  renderThemeToggle,
  renderTsConfig,
} from "@nextbirz/templates";
import { collectAllIntegrations, type EnvVarEntry } from "@nextbirz/integrations";
import { VirtualFileSystem, type FlushOptions, type FlushResult } from "./vfs.js";

export interface ProjectPlan {
  config: NextBirzConfig;
  resolved: ResolvedPaths;
  compatibility: CompatibilityReport;
  vfs: VirtualFileSystem;
  postInstallNotes: string[];
}

export interface GenerateProjectResult extends ProjectPlan {
  flush: FlushResult;
}

function sortRecord(obj: Record<string, string>): Record<string, string> {
  const sorted: Record<string, string> = {};
  for (const key of Object.keys(obj).sort((a, b) => a.localeCompare(b))) {
    sorted[key] = obj[key]!;
  }
  return sorted;
}

function renderEnvExample(envVars: EnvVarEntry[]): string {
  const lines = ["# Environment Variables — copy to .env.local and fill in real values", ""];
  if (envVars.length === 0) {
    lines.push('NEXT_PUBLIC_APP_URL="http://localhost:3000"');
    return lines.join("\n") + "\n";
  }
  for (const item of envVars) {
    if (item.comment) {
      lines.push(`# ${item.comment}`);
    }
    lines.push(`${item.key}="${item.value}"`);
  }
  return lines.join("\n") + "\n";
}

function addArchitectureStarterFiles(
  vfs: VirtualFileSystem,
  config: NextBirzConfig,
  resolved: ResolvedPaths,
): void {
  const isTs = config.project.language === "typescript";
  const ext = resolved.ext;

  // Shared app metadata config (present cleanly across every architecture)
  vfs.addFile(
    `${resolved.dirs.config}/site.${ext}`,
    `export const siteConfig = {
  name: "${config.project.name}",
  description: "${config.project.description}",
}${isTs ? " as const" : ""};
`,
  );

  // Architecture-specific starter structure (meaningful files only — zero empty folders)
  if (config.architecture.preset === "clean-architecture") {
    vfs.addFile(
      `${resolved.dirs.domain}/entities/base-entity.${ext}`,
      isTs
        ? `export interface BaseEntity {
  id: string;
  createdAt: Date;
  updatedAt: Date;
}
`
        : `export function createBaseEntity(id) {
  const now = new Date();
  return { id, createdAt: now, updatedAt: now };
}
`,
    );
  } else if (config.architecture.preset === "modular-monolith") {
    vfs.addFile(
      `${resolved.dirs.types}/module.${ext}`,
      isTs
        ? `export interface DomainModuleMeta {
  name: string;
  version: string;
}
`
        : `export const MODULE_CONTRACT_VERSION = "1.0.0";\n`,
    );
  }
}

export function planProjectGeneration(
  input: NextBirzConfig | ShorthandNextBirzConfig,
): ProjectPlan {
  const config = normalizeConfig(input as ShorthandNextBirzConfig);
  const compatibility = validateCompatibility(config);

  if (!compatibility.valid) {
    const details = compatibility.errors
      .map((e) => `[${e.code}] ${e.message}${e.suggestion ? ` (${e.suggestion})` : ""}`)
      .join("\n  - ");
    throw new Error(`Incompatible technology configuration:\n  - ${details}`);
  }

  const resolved = resolveArchitecturePaths(config);
  const integrations = collectAllIntegrations(config, resolved);
  const nextMeta = NEXT_VERSION_MAP[config.project.nextVersion];
  const isTs = config.project.language === "typescript";
  const ext = resolved.ext;
  const jsxExt = resolved.jsxExt;

  const vfs = new VirtualFileSystem();

  // 1. Add integration files
  vfs.addFiles(integrations.files);

  // 2. Build package.json
  const dependencies: Record<string, string> = {
    next: nextMeta.next,
    react: nextMeta.react,
    "react-dom": nextMeta.reactDom,
    ...integrations.dependencies,
  };

  const devDependencies: Record<string, string> = {
    ...integrations.devDependencies,
  };

  if (isTs) {
    devDependencies["typescript"] = "^5.8.0";
    devDependencies["@types/node"] = "^22.10.0";
    devDependencies["@types/react"] = nextMeta.typesReact;
    devDependencies["@types/react-dom"] = nextMeta.typesReactDom;
  }

  if (config.project.eslint) {
    devDependencies["eslint"] = "^9.22.0";
    devDependencies["eslint-config-next"] = nextMeta.eslintConfigNext;
  }

  if (config.project.prettier) {
    devDependencies["prettier"] = "^3.5.0";
  }

  const scripts: Record<string, string> = {
    dev: "next dev",
    build: "next build",
    start: "next start",
    ...integrations.scripts,
  };

  if (config.project.eslint) {
    // Next.js 16 removed `next lint`; native `eslint .` works on both Next 15 & 16 with flat config
    scripts["lint"] = "eslint .";
  }
  if (isTs) {
    scripts["typecheck"] = "tsc --noEmit";
  }
  if (config.project.prettier) {
    scripts["format"] = 'prettier --write "**/*.{ts,tsx,js,jsx,mjs,json,css,md}"';
  }

  const packageJson = {
    name: config.project.name,
    version: "0.1.0",
    private: true,
    description: config.project.description,
    scripts,
    dependencies: sortRecord(dependencies),
    devDependencies: sortRecord(devDependencies),
  };

  vfs.addFile("package.json", JSON.stringify(packageJson, null, 2) + "\n");

  // 3. Config & tooling files
  vfs.addFile(
    isTs ? "next.config.ts" : "next.config.mjs",
    renderNextConfig(config, {
      serverExternalPackages: integrations.serverExternalPackages,
      styledComponents: Boolean(integrations.styledComponents),
      vanillaExtract: Boolean(integrations.vanillaExtract),
      bundleAnalyzer: Boolean(integrations.bundleAnalyzer),
      securityHeaders: config.devtools.securityHeaders,
    }),
  );

  vfs.addFile(
    isTs ? "tsconfig.json" : "jsconfig.json",
    renderTsConfig(config, resolved),
  );

  if (config.project.eslint) {
    vfs.addFile("eslint.config.mjs", renderEslintConfig(config));
  }

  if (config.project.prettier) {
    vfs.addFile(".prettierrc", renderPrettierConfig());
    vfs.addFile(".prettierignore", ".next/\nnode_modules/\ncoverage/\n");
  }

  vfs.addFile(".gitignore", renderGitignore(config));
  vfs.addFile(".env.example", renderEnvExample(integrations.envVars));
  vfs.addFile(
    isTs ? "nextbirz.config.ts" : "nextbirz.config.mjs",
    serializeConfigFile(config),
  );

  // 4. Environment validation
  if (config.devtools.envValidation) {
    vfs.addFile(
      `${resolved.dirs.config}/env.${ext}`,
      renderEnvValidation(config, integrations.envVars),
    );
  }

  // 5. Architecture starter files
  addArchitectureStarterFiles(vfs, config, resolved);

  // 6. Logo assets, theme toggle, root layout & home page
  const logoSvg = renderNextBirzLogoSvg();
  vfs.addFile("public/nextbirz-logo.svg", logoSvg);
  vfs.addFile(`${resolved.dirs.app}/icon.svg`, logoSvg);
  vfs.addFile(
    `${resolved.dirs.sharedComponents}/theme-toggle.${jsxExt}`,
    renderThemeToggle(config),
  );
  vfs.addFile(
    `${resolved.dirs.app}/layout.${jsxExt}`,
    renderRootLayout(config, resolved, integrations.layoutProviders, integrations.globalStyleImports),
  );
  vfs.addFile(
    `${resolved.dirs.app}/page.${jsxExt}`,
    renderHomePage(config, resolved),
  );

  // 7. Project README
  vfs.addFile(
    "README.md",
    renderProjectReadme(config, resolved, scripts, integrations.postInstallNotes),
  );

  return {
    config,
    resolved,
    compatibility,
    vfs,
    postInstallNotes: integrations.postInstallNotes,
  };
}

export function generateProject(
  input: NextBirzConfig | ShorthandNextBirzConfig,
  targetDir: string,
  options: FlushOptions = {},
): GenerateProjectResult {
  const plan = planProjectGeneration(input);
  const flush = plan.vfs.flushToDisk(targetDir, options);
  return {
    ...plan,
    flush,
  };
}
