import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { normalizeConfig } from "./defaults.js";
import type { NextBirzConfig, ShorthandNextBirzConfig } from "./schema.js";

export const CONFIG_FILENAMES = [
  "nextbirz.config.ts",
  "nextbirz.config.mjs",
  "nextbirz.config.js",
  "nextbirz.config.json",
] as const;

export interface LoadedConfig {
  config: NextBirzConfig;
  filePath: string;
}

export function findConfigFile(cwd: string): string | null {
  for (const filename of CONFIG_FILENAMES) {
    const candidate = path.join(cwd, filename);
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

/**
 * Converts a plain JS/TS object literal (unquoted keys, single quotes, trailing commas)
 * into strict JSON without using eval() or new Function().
 */
function safeObjectLiteralToJson(literal: string): string {
  // Remove single-line // comments only outside quoted strings
  let out = "";
  let inSingle = false;
  let inDouble = false;
  let escaped = false;

  for (let i = 0; i < literal.length; i++) {
    const ch = literal[i]!;
    const next = literal[i + 1];

    if (escaped) {
      out += ch;
      escaped = false;
      continue;
    }

    if ((inSingle || inDouble) && ch === "\\") {
      out += ch;
      escaped = true;
      continue;
    }

    if (!inDouble && ch === "'") {
      inSingle = !inSingle;
      out += '"';
      continue;
    }

    if (!inSingle && ch === '"') {
      inDouble = !inDouble;
      out += ch;
      continue;
    }

    if (!inSingle && !inDouble && ch === "/" && next === "/") {
      while (i < literal.length && literal[i] !== "\n") {
        i++;
      }
      out += "\n";
      continue;
    }

    // Escape literal double quotes that appeared inside a single-quoted JS string
    if (inSingle && ch === '"') {
      out += '\\"';
      continue;
    }

    out += ch;
  }

  // Quote unquoted object keys (e.g. `architecture: "feature-based"` -> `"architecture": "feature-based"`)
  out = out.replace(/([{,]\s*)([a-zA-Z_$][a-zA-Z0-9_$]*)(\s*:)/g, '$1"$2"$3');
  // Remove trailing commas before } or ]
  out = out.replace(/,(\s*[}\]])/g, "$1");
  return out;
}

/**
 * Parses a JS/TS/JSON NextBirz config file without executing arbitrary code.
 * Supports JSON and static TypeScript/JavaScript `export default { ... }` configs.
 */
function parseTypeScriptConfigObject(source: string): ShorthandNextBirzConfig {
  const withoutBlockComments = source.replace(/\/\*[\s\S]*?\*\//g, "");
  const lines = withoutBlockComments
    .split(/\r?\n/)
    .filter(
      (line) =>
        !line.trim().startsWith("import ") &&
        !line.trim().startsWith("export type ") &&
        !line.trim().startsWith("export interface "),
    );

  let body = lines.join("\n").trim();

  // Extract object from `export default defineConfig({ ... })`, `export default { ... }`,
  // or `const config = { ... }; export default config;`
  const defineMatch = body.match(/export\s+default\s+defineConfig\s*\(([\s\S]*)\)\s*;?\s*$/);
  if (defineMatch && defineMatch[1]) {
    body = defineMatch[1].trim();
  } else {
    const exportDefaultMatch = body.match(
      /export\s+default\s+([\s\S]*?)(?:\s+as\s+const|\s+satisfies\s+[\w.<>]+)?\s*;?\s*$/,
    );
    if (exportDefaultMatch && exportDefaultMatch[1]) {
      const expr = exportDefaultMatch[1].trim();
      if (expr.startsWith("{")) {
        body = expr;
      } else {
        const varRegex = new RegExp(
          `(?:const|let|var)\\s+${expr.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:\\s*:\\s*[^=]+)?\\s*=\\s*([\\s\\S]*?)(?:\\s+as\\s+const|\\s+satisfies\\s+[\\w.<>]+)?;?\\s*export\\s+default`,
        );
        const varMatch = body.match(varRegex);
        if (varMatch && varMatch[1]) {
          body = varMatch[1].trim();
        }
      }
    }
  }

  // Strip trailing `as const` or `satisfies ...`
  body = body.replace(/\s+(?:as\s+const|satisfies\s+[\w.<>]+)\s*;?\s*$/, "");

  const jsonCandidate = safeObjectLiteralToJson(body);
  const parsed = JSON.parse(jsonCandidate) as ShorthandNextBirzConfig;
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Config file did not export a valid configuration object.");
  }
  return parsed;
}

export async function loadConfig(cwd: string, explicitPath?: string): Promise<LoadedConfig> {
  const filePath = explicitPath ? path.resolve(cwd, explicitPath) : findConfigFile(cwd);
  if (!filePath || !fs.existsSync(filePath)) {
    throw new Error(
      `No NextBirz configuration file found in ${cwd}. Expected one of: ${CONFIG_FILENAMES.join(", ")}.`,
    );
  }

  const ext = path.extname(filePath).toLowerCase();
  const fallbackName = path.basename(cwd);

  if (ext === ".json") {
    const raw = JSON.parse(fs.readFileSync(filePath, "utf-8")) as ShorthandNextBirzConfig;
    return { config: normalizeConfig(raw, fallbackName), filePath };
  }

  if (ext === ".mjs" || ext === ".js") {
    try {
      const mod = (await import(`${pathToFileURL(filePath).href}?t=${Date.now()}`)) as {
        default?: ShorthandNextBirzConfig;
      };
      if (mod.default && typeof mod.default === "object") {
        return { config: normalizeConfig(mod.default, fallbackName), filePath };
      }
    } catch {
      // Fall back to static object extraction if CJS or syntax differs
    }
  }

  const source = fs.readFileSync(filePath, "utf-8");
  const raw = parseTypeScriptConfigObject(source);
  return { config: normalizeConfig(raw, fallbackName), filePath };
}

/**
 * Serializes a NextBirzConfig to a clean, self-contained nextbirz.config.ts or nextbirz.config.mjs file.
 */
export function serializeConfigFile(config: NextBirzConfig): string {
  const isTs = config.project.language === "typescript";
  const json = JSON.stringify(config, null, 2);

  if (isTs) {
    return `/**
 * NextBirz project configuration (schema v${config.schemaVersion})
 * Read by NextBirz CLI generators, doctor, and config commands.
 */
const config = ${json} as const;

export type NextBirzProjectConfig = typeof config;
export default config;
`;
  }

  return `/**
 * NextBirz project configuration (schema v${config.schemaVersion})
 * Read by NextBirz CLI generators, doctor, and config commands.
 */
const config = ${json};

export default config;
`;
}
