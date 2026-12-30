import { NextResponse, type NextRequest } from "next/server";
import { isSafeProjectName, normalizeConfig, type ShorthandNextBirzConfig } from "@nextbirz/config";
import { planProjectGeneration } from "@nextbirz/core";
import { createZipArchive } from "@/lib/zip";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Expected configuration object" }, { status: 400 });
  }

  try {
    const config = normalizeConfig(body as ShorthandNextBirzConfig);
    if (!isSafeProjectName(config.project.name)) {
      return NextResponse.json({ error: "Invalid project name" }, { status: 400 });
    }
    const plan = planProjectGeneration(config);
    const safeArchiveName = config.project.name.replace(/^@[^/]+\//, "");
    const zipBuffer = createZipArchive(safeArchiveName, plan.vfs.toRecord());

    return new NextResponse(new Uint8Array(zipBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${safeArchiveName}.zip"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to build project archive" },
      { status: 400 },
    );
  }
}
