import path from "node:path";
import { assertPathWithinRoot } from "@nextbirz/architecture";
import {
  isSafeProjectName,
  normalizeConfig,
  type NextBirzConfig,
  type ShorthandNextBirzConfig,
} from "@nextbirz/config";
import { generateProject, planProjectGeneration } from "@nextbirz/core";
import { validateCompatibility } from "@nextbirz/compatibility";

export function isLocalStudioEnabled(): boolean {
  return process.env.NEXTBIRZ_LOCAL_UI === "1";
}

export function getLocalStudioBaseDir(): string {
  return path.resolve(process.env.NEXTBIRZ_UI_CWD || process.cwd());
}

/**
 * Validates that a local Studio request originates from localhost (defense against CSRF / DNS rebinding).
 */
export function isLocalhostOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // Same-origin / non-browser local calls
  try {
    const parsed = new URL(origin);
    return (
      parsed.hostname === "localhost" ||
      parsed.hostname === "127.0.0.1" ||
      parsed.hostname === "::1" ||
      parsed.hostname === "[::1]"
    );
  } catch {
    return false;
  }
}

export function previewStudioProject(rawInput: ShorthandNextBirzConfig) {
  const config: NextBirzConfig = normalizeConfig(rawInput);
  const compatibility = validateCompatibility(config);

  if (!compatibility.valid) {
    return {
      ok: false as const,
      config,
      compatibility,
      files: [] as Array<{ path: string; content: string; size: number }>,
      postInstallNotes: [] as string[],
      localMode: isLocalStudioEnabled(),
      baseDir: isLocalStudioEnabled() ? getLocalStudioBaseDir() : undefined,
    };
  }

  const plan = planProjectGeneration(config);
  const record = plan.vfs.toRecord();
  const files = Object.entries(record).map(([filePath, content]) => ({
    path: filePath,
    content,
    size: Buffer.byteLength(content, "utf-8"),
  }));

  return {
    ok: true as const,
    config,
    compatibility,
    files,
    postInstallNotes: plan.postInstallNotes,
    localMode: isLocalStudioEnabled(),
    baseDir: isLocalStudioEnabled() ? getLocalStudioBaseDir() : undefined,
  };
}

export interface LocalGenerateInput {
  config: ShorthandNextBirzConfig;
  folderName?: string;
  overwrite?: boolean;
}

/**
 * Safely generates a NextBirz project to the local filesystem when `nextbirz ui` is active.
 * Refuses to run unless NEXTBIRZ_LOCAL_UI=1, blocks path traversal, and never overwrites without explicit confirmation.
 */
export function generateStudioProjectLocally(input: LocalGenerateInput) {
  if (!isLocalStudioEnabled()) {
    return {
      status: 403 as const,
      error: "Direct folder generation is only available when running locally via `nextbirz ui`.",
    };
  }

  const config = normalizeConfig(input.config);
  const compatibility = validateCompatibility(config);
  if (!compatibility.valid) {
    return {
      status: 400 as const,
      error: "Configuration has compatibility errors.",
      compatibility,
    };
  }

  const folderName = (input.folderName ?? config.project.name).trim();
  if (!isSafeProjectName(folderName)) {
    return {
      status: 400 as const,
      error: `Invalid target folder name "${folderName}". Use a safe folder name without path traversal.`,
    };
  }

  const baseDir = getLocalStudioBaseDir();
  // Strip npm scope prefix (@org/name -> name) when deriving folder inside baseDir
  const safeFolder = folderName.includes("/") ? folderName.split("/").pop()! : folderName;
  const targetDir = assertPathWithinRoot(baseDir, safeFolder);

  // Detect conflicts first so the UI can ask explicit user confirmation before overwriting
  const plan = planProjectGeneration(config);
  const dryFlush = plan.vfs.flushToDisk(targetDir, { dryRun: true, overwrite: false });
  if (dryFlush.conflicts.length > 0 && !input.overwrite) {
    return {
      status: 409 as const,
      error: `Target directory already contains ${dryFlush.conflicts.length} conflicting file(s). Confirm overwrite to proceed.`,
      conflicts: dryFlush.conflicts,
      targetDir,
    };
  }

  const result = generateProject(config, targetDir, {
    dryRun: false,
    overwrite: Boolean(input.overwrite),
  });

  const pm = config.project.packageManager;
  const runCmd = pm === "npm" ? "npm run" : pm;

  return {
    status: 200 as const,
    targetDir,
    written: result.flush.written,
    skipped: result.flush.skipped,
    postInstallNotes: result.postInstallNotes,
    nextSteps: [
      `cd "${targetDir}"`,
      `${pm} install`,
      `${runCmd} dev`,
    ],
  };
}
