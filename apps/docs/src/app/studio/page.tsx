import { createDefaultConfig } from "@nextbirz/config";
import { previewStudioProject } from "@/lib/studio-server";
import { StudioClient } from "./studio-client";

export const dynamic = "force-dynamic";

export default function StudioPage() {
  const initialConfig = createDefaultConfig("my-nextbirz-app");
  const initialPreview = previewStudioProject(initialConfig);

  return <StudioClient initialConfig={initialConfig} initialPreview={initialPreview} />;
}
