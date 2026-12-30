import path from "node:path";
import {
  isSafeRelativeDirectory,
  NamingConventionSchema,
  type NamingConvention,
  type NextBirzConfig,
} from "@nextbirz/config";
import {
  getArchitecturePreset,
  type ArchitectureDefinition,
  type ArchitectureDirectoryMap,
} from "./presets.js";

export interface CustomArchitecturePresetFile {
  name: string;
  preset: "custom";
  directories: Partial<ArchitectureDirectoryMap>;
  namingConvention: NamingConvention;
  barrelExports: boolean;
  moduleBoundaries: boolean;
}

const VALID_DIRECTORY_KEYS = new Set<string>([
  "app",
  "components",
  "ui",
  "sharedComponents",
  "hooks",
  "lib",
  "config",
  "types",
  "utils",
  "services",
  "schemas",
  "actions",
  "features",
  "modules",
  "domain",
  "application",
  "infrastructure",
  "presentation",
  "db",
  "auth",
  "store",
  "apiClient",
  "providers",
]);

/**
 * Validates an architecture preset name and rejects path traversal or unsafe characters.
 */
export function assertSafeArchitectureName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed || !/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(trimmed) || trimmed.includes("..")) {
    throw new Error(
      `Invalid architecture name "${name}". Use letters, numbers, hyphens, dots, or underscores without path traversal.`,
    );
  }
  return trimmed;
}

/**
 * Ensures a resolved filesystem path remains strictly within the allowed root directory.
 */
export function assertPathWithinRoot(rootDir: string, candidatePath: string): string {
  if (candidatePath.includes("\0")) {
    throw new Error("Path must not contain null bytes.");
  }
  const resolvedRoot = path.resolve(rootDir);
  const resolvedCandidate = path.resolve(resolvedRoot, candidatePath);
  const relative = path.relative(resolvedRoot, resolvedCandidate);
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new Error(
      `Path "${candidatePath}" resolves outside the project directory (${resolvedRoot}).`,
    );
  }
  return resolvedCandidate;
}

/**
 * Validates custom architecture JSON content and ensures every directory stays within projectRoot.
 */
export function validateCustomArchitectureJson(
  raw: unknown,
  projectRoot: string,
): CustomArchitecturePresetFile {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error("Custom architecture JSON must be a JSON object.");
  }

  const obj = raw as Record<string, unknown>;
  if (typeof obj.name !== "string") {
    throw new Error('Custom architecture JSON requires a string "name".');
  }
  const name = assertSafeArchitectureName(obj.name);

  if (obj.preset !== undefined && obj.preset !== "custom") {
    throw new Error('Custom architecture JSON "preset" must be "custom".');
  }

  if (!obj.directories || typeof obj.directories !== "object" || Array.isArray(obj.directories)) {
    throw new Error('Custom architecture JSON requires a "directories" object.');
  }

  const directories: Partial<ArchitectureDirectoryMap> = {};
  for (const [key, value] of Object.entries(obj.directories as Record<string, unknown>)) {
    if (!VALID_DIRECTORY_KEYS.has(key)) {
      throw new Error(`Unknown architecture directory key "${key}".`);
    }
    if (typeof value !== "string" || !isSafeRelativeDirectory(value)) {
      throw new Error(
        `Invalid directory path for "${key}": "${String(value)}". Must be a safe relative path inside the project.`,
      );
    }
    // Verify the resolved directory stays inside the project root
    assertPathWithinRoot(projectRoot, value);
    (directories as Record<string, string>)[key] = value.trim().replace(/^\/+|\/+$/g, "");
  }

  const namingResult = NamingConventionSchema.safeParse(obj.namingConvention ?? "kebab-case");
  if (!namingResult.success) {
    throw new Error(
      `Invalid namingConvention "${String(obj.namingConvention)}". Use kebab-case, camelCase, or PascalCase.`,
    );
  }

  if (obj.barrelExports !== undefined && typeof obj.barrelExports !== "boolean") {
    throw new Error('Custom architecture JSON "barrelExports" must be a boolean.');
  }
  if (obj.moduleBoundaries !== undefined && typeof obj.moduleBoundaries !== "boolean") {
    throw new Error('Custom architecture JSON "moduleBoundaries" must be a boolean.');
  }

  return {
    name,
    preset: "custom",
    directories,
    namingConvention: namingResult.data,
    barrelExports: (obj.barrelExports as boolean | undefined) ?? true,
    moduleBoundaries: (obj.moduleBoundaries as boolean | undefined) ?? true,
  };
}

export interface ResolvedPaths {
  /** Base source prefix: "src" or "" */
  srcRoot: string;
  /** File extension for non-JSX code: "ts" or "js" */
  ext: "ts" | "js";
  /** File extension for JSX code: "tsx" or "jsx" */
  jsxExt: "tsx" | "jsx";
  /** Import alias prefix without trailing wildcard (e.g. "@/") */
  aliasPrefix: string;
  /** Resolved directories relative to project root (includes src/ when srcDir=true) */
  dirs: ArchitectureDirectoryMap;
  /** Logical directory paths relative to srcRoot (for import alias resolution) */
  importDirs: ArchitectureDirectoryMap;
  /** Next.js 16 uses proxy.ts, Next.js 15 uses middleware.ts */
  proxyFile: string;
  /** Exported function name for Next.js network boundary */
  proxyExportName: "proxy" | "middleware";
  /** Architecture definition */
  definition: ArchitectureDefinition;
}

function joinPosix(...segments: string[]): string {
  return segments.filter(Boolean).join("/").replace(/\/+/g, "/");
}

export function resolveArchitecturePaths(config: NextBirzConfig): ResolvedPaths {
  const definition = getArchitecturePreset(config.architecture.preset);
  const srcRoot = config.project.srcDir ? "src" : "";
  const isTs = config.project.language === "typescript";
  const ext = isTs ? "ts" : "js";
  const jsxExt = isTs ? "tsx" : "jsx";
  const aliasPrefix = config.project.importAlias.replace(/\*$/, "");

  const mergedLogical = { ...definition.directories } as ArchitectureDirectoryMap;
  for (const [key, value] of Object.entries(config.architecture.directories)) {
    if (key in mergedLogical && value && value.trim().length > 0) {
      if (!isSafeRelativeDirectory(value)) {
        throw new Error(
          `Unsafe directory override for "${key}": "${value}". Paths must stay inside the project root.`,
        );
      }
      (mergedLogical as unknown as Record<string, string>)[key] = value
        .trim()
        .replace(/^\/+|\/+$/g, "");
    }
  }

  const dirs = {} as ArchitectureDirectoryMap;
  const importDirs = {} as ArchitectureDirectoryMap;

  for (const key of Object.keys(mergedLogical) as Array<keyof ArchitectureDirectoryMap>) {
    const rel = mergedLogical[key];
    importDirs[key] = rel;
    dirs[key] = joinPosix(srcRoot, rel);
  }

  const usesProxy = config.project.nextVersion === "16";
  const proxyBase = usesProxy ? `proxy.${ext}` : `middleware.${ext}`;
  const proxyFile = joinPosix(srcRoot, proxyBase);

  return {
    srcRoot,
    ext,
    jsxExt,
    aliasPrefix,
    dirs,
    importDirs,
    proxyFile,
    proxyExportName: usesProxy ? "proxy" : "middleware",
    definition,
  };
}

export function toImportPath(resolved: ResolvedPaths, relativeToSrc: string): string {
  const clean = relativeToSrc.replace(/^\/+/, "").replace(/\.(ts|tsx|js|jsx)$/, "");
  return `${resolved.aliasPrefix}${clean}`;
}

export function splitWords(input: string): string[] {
  return input
    .trim()
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_\-/\s]+/g, " ")
    .split(" ")
    .filter(Boolean);
}

export function toKebabCase(input: string): string {
  return splitWords(input)
    .map((w) => w.toLowerCase())
    .join("-");
}

export function toCamelCase(input: string): string {
  const words = splitWords(input);
  return words
    .map((w, i) => (i === 0 ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()))
    .join("");
}

export function toPascalCase(input: string): string {
  return splitWords(input)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join("");
}

export function formatFileName(name: string, convention: NamingConvention): string {
  switch (convention) {
    case "kebab-case":
      return toKebabCase(name);
    case "camelCase":
      return toCamelCase(name);
    case "PascalCase":
      return toPascalCase(name);
  }
}

export function createCustomArchitectureTemplate(
  name: string,
  directories: Partial<ArchitectureDirectoryMap>,
): string {
  const safeName = assertSafeArchitectureName(name);
  for (const [key, value] of Object.entries(directories)) {
    if (value !== undefined && !isSafeRelativeDirectory(value)) {
      throw new Error(`Invalid directory path for "${key}": "${value}".`);
    }
  }
  const preset = {
    name: safeName,
    preset: "custom",
    directories: {
      app: "app",
      components: "components",
      features: "features",
      lib: "lib",
      config: "config",
      hooks: "hooks",
      types: "types",
      utils: "utils",
      ...directories,
    },
    namingConvention: "kebab-case",
    barrelExports: true,
    moduleBoundaries: true,
  };
  return JSON.stringify(preset, null, 2) + "\n";
}
