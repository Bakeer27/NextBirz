import { NextResponse, type NextRequest } from "next/server";
import type { ShorthandNextBirzConfig } from "@nextbirz/config";
import { previewStudioProject } from "@/lib/studio-server";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Expected a configuration object" }, { status: 400 });
  }

  try {
    const preview = previewStudioProject(body as ShorthandNextBirzConfig);
    return NextResponse.json(preview);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to preview project" },
      { status: 400 },
    );
  }
}
