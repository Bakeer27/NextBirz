import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createDefaultConfig } from "@nextbirz/config";
import {
  generateStudioProjectLocally,
  isLocalhostOrigin,
  previewStudioProject,
} from "../apps/docs/src/lib/studio-server.js";
import { createZipArchive } from "../apps/docs/src/lib/zip.js";

const tempDirs: string[] = [];
const originalLocalUi = process.env.NEXTBIRZ_LOCAL_UI;
const originalUiCwd = process.env.NEXTBIRZ_UI_CWD;

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "nextbirz-studio-test-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  process.env.NEXTBIRZ_LOCAL_UI = originalLocalUi;
  process.env.NEXTBIRZ_UI_CWD = originalUiCwd;
  for (const dir of tempDirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe("NextBirz Visual Studio backend", () => {
  it("previews compatible stacks and reports incompatible stacks cleanly", () => {
    const okPreview = previewStudioProject(createDefaultConfig("studio-demo"));
    expect(okPreview.ok).toBe(true);
    expect(okPreview.files.some((f) => f.path === "package.json")).toBe(true);
    expect(okPreview.files.some((f) => f.path === "nextbirz.config.ts")).toBe(true);

    const badPreview = previewStudioProject({
      name: "bad-studio-demo",
      database: { provider: "postgresql", orm: "mongoose" },
    });
    expect(badPreview.ok).toBe(false);
    expect(badPreview.compatibility.valid).toBe(false);
    expect(badPreview.files.length).toBe(0);
  });

  it("blocks direct folder generation when NEXTBIRZ_LOCAL_UI is not enabled", () => {
    delete process.env.NEXTBIRZ_LOCAL_UI;
    const res = generateStudioProjectLocally({
      config: createDefaultConfig("blocked-app"),
    });
    expect(res.status).toBe(403);
  });

  it("validates folder names, detects conflicts before overwriting, and writes safely in local mode", () => {
    const baseDir = makeTempDir();
    process.env.NEXTBIRZ_LOCAL_UI = "1";
    process.env.NEXTBIRZ_UI_CWD = baseDir;

    // Path traversal blocked
    const traversal = generateStudioProjectLocally({
      config: createDefaultConfig("safe-app"),
      folderName: "../escape-dir",
    });
    expect(traversal.status).toBe(400);

    // First clean write succeeds
    const created = generateStudioProjectLocally({
      config: createDefaultConfig("studio-app"),
    });
    expect(created.status).toBe(200);
    if (created.status === 200) {
      expect(fs.existsSync(path.join(created.targetDir, "package.json"))).toBe(true);
    }

    // Second write without overwrite returns 409 conflict instead of overwriting
    const conflict = generateStudioProjectLocally({
      config: createDefaultConfig("studio-app"),
      overwrite: false,
    });
    expect(conflict.status).toBe(409);

    // Confirmed overwrite succeeds
    const overwritten = generateStudioProjectLocally({
      config: createDefaultConfig("studio-app"),
      overwrite: true,
    });
    expect(overwritten.status).toBe(200);
  });

  it("verifies localhost-only Origin header checks and produces valid ZIP archives", () => {
    const localReq = new Request("http://127.0.0.1:3333/api/studio/generate", {
      headers: { origin: "http://localhost:3333" },
    });
    const remoteReq = new Request("http://127.0.0.1:3333/api/studio/generate", {
      headers: { origin: "https://evil.example.com" },
    });
    expect(isLocalhostOrigin(localReq)).toBe(true);
    expect(isLocalhostOrigin(remoteReq)).toBe(false);

    const zip = createZipArchive("my-app", {
      "package.json": '{"name":"my-app"}',
      "README.md": "# my-app\n",
    });
    // Standard ZIP local file header magic bytes: PK\x03\x04
    expect(zip.readUInt32LE(0)).toBe(0x04034b50);
    expect(zip.includes(Buffer.from("my-app/package.json"))).toBe(true);
    expect(zip.includes(Buffer.from("my-app/README.md"))).toBe(true);
  });
});
