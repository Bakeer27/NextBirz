import { NextResponse, type NextRequest } from "next/server";
import type { ShorthandNextBirzConfig } from "@nextbirz/config";
import {
  generateStudioProjectLocally,
  isLocalhostOrigin,
} from "@/lib/studio-server";

export async function POST(request: NextRequest) {
  if (!isLocalhostOrigin(request)) {
    return NextResponse.json(
      { error: "Cross-origin requests are not permitted for local generation." },
      { status: 403 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  if (!body || typeof body !== "object" || !("config" in body)) {
    return NextResponse.json({ error: "Missing config payload" }, { status: 400 });
  }

  const payload = body as {
    config: ShorthandNextBirzConfig;
    folderName?: string;
    overwrite?: boolean;
  };

  try {
    const result = generateStudioProjectLocally(payload);
    return NextResponse.json(result, { status: result.status });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to generate project" },
      { status: 400 },
    );
  }
}
