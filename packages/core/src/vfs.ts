import fs from "node:fs";
import path from "node:path";

export interface FlushOptions {
  dryRun?: boolean;
  overwrite?: boolean;
}

export interface FlushResult {
  dryRun: boolean;
  written: string[];
  skipped: string[];
  conflicts: string[];
}

/**
 * Validates and normalizes a relative virtual file path, blocking path traversal,
 * absolute paths, Windows drive letters, and null bytes.
 */
function sanitizeVirtualPath(relativePath: string): string {
  if (!relativePath || relativePath.includes("\0")) {
    throw new Error("File path cannot be empty or contain null bytes.");
  }
  if (/^[a-zA-Z]:/.test(relativePath) || relativePath.startsWith("\\\\") || relativePath.startsWith("//")) {
    throw new Error(`Absolute or UNC paths are not permitted: "${relativePath}".`);
  }
  const normalized = relativePath.replace(/\\/g, "/").replace(/^\/+/, "");
  if (!normalized) {
    throw new Error("File path cannot be empty.");
  }
  const segments = normalized.split("/");
  if (segments.some((seg) => seg === ".." || seg === ".")) {
    throw new Error(`Path traversal segments are not permitted: "${relativePath}".`);
  }
  return normalized;
}

/**
 * Resolves a relative path inside targetDir and asserts it cannot escape targetDir.
 */
function resolveSafeTargetPath(targetDir: string, relPath: string): string {
  const root = path.resolve(targetDir);
  const absPath = path.resolve(root, relPath);
  const rel = path.relative(root, absPath);
  if (rel.startsWith("..") || path.isAbsolute(rel)) {
    throw new Error(`Refusing to write outside target directory: "${relPath}".`);
  }
  return absPath;
}

/**
 * In-memory file staging tree that prevents partial writes, empty folders,
 * path traversal, and silent overwrites of existing user files.
 */
export class VirtualFileSystem {
  private readonly files = new Map<string, string>();

  addFile(relativePath: string, content: string): void {
    const normalized = sanitizeVirtualPath(relativePath);
    this.files.set(normalized, content);
  }

  addFiles(fileMap: Record<string, string>): void {
    for (const [relPath, content] of Object.entries(fileMap)) {
      this.addFile(relPath, content);
    }
  }

  hasFile(relativePath: string): boolean {
    const normalized = relativePath.replace(/\\/g, "/").replace(/^\/+/, "");
    return this.files.has(normalized);
  }

  getFile(relativePath: string): string | undefined {
    const normalized = relativePath.replace(/\\/g, "/").replace(/^\/+/, "");
    return this.files.get(normalized);
  }

  listFiles(): string[] {
    return [...this.files.keys()].sort((a, b) => a.localeCompare(b));
  }

  toRecord(): Record<string, string> {
    const result: Record<string, string> = {};
    for (const filePath of this.listFiles()) {
      result[filePath] = this.files.get(filePath)!;
    }
    return result;
  }

  flushToDisk(targetDir: string, options: FlushOptions = {}): FlushResult {
    const { dryRun = false, overwrite = false } = options;
    const written: string[] = [];
    const skipped: string[] = [];
    const conflicts: string[] = [];

    const sortedPaths = this.listFiles();

    // First pass: verify containment and detect conflicts before writing anything
    for (const relPath of sortedPaths) {
      const absPath = resolveSafeTargetPath(targetDir, relPath);
      if (fs.existsSync(absPath)) {
        if (overwrite) {
          written.push(relPath);
        } else {
          conflicts.push(relPath);
          skipped.push(relPath);
        }
      } else {
        written.push(relPath);
      }
    }

    if (dryRun) {
      return { dryRun: true, written, skipped, conflicts };
    }

    // Second pass: materialize only non-conflicting (or explicitly overwritten) files
    for (const relPath of written) {
      const absPath = resolveSafeTargetPath(targetDir, relPath);
      const dir = path.dirname(absPath);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(absPath, this.files.get(relPath)!, "utf-8");
    }

    return { dryRun: false, written, skipped, conflicts };
  }
}
