import type { NextBirzConfig } from "@nextbirz/config";
import type { ResolvedPaths } from "@nextbirz/architecture";
import type { LayoutProviderSpec } from "@nextbirz/templates";

export interface EnvVarEntry {
  key: string;
  value: string;
  comment?: string;
}

export interface IntegrationContribution {
  files: Record<string, string>;
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
  scripts: Record<string, string>;
  envVars: EnvVarEntry[];
  serverExternalPackages: string[];
  layoutProviders: LayoutProviderSpec[];
  globalStyleImports: string[];
  styledComponents?: boolean;
  vanillaExtract?: boolean;
  bundleAnalyzer?: boolean;
  postInstallNotes: string[];
}

export function createEmptyContribution(): IntegrationContribution {
  return {
    files: {},
    dependencies: {},
    devDependencies: {},
    scripts: {},
    envVars: [],
    serverExternalPackages: [],
    layoutProviders: [],
    globalStyleImports: [],
    postInstallNotes: [],
  };
}

export function mergeContributions(items: IntegrationContribution[]): IntegrationContribution {
  const merged = createEmptyContribution();
  const seenEnv = new Set<string>();

  for (const item of items) {
    Object.assign(merged.files, item.files);
    Object.assign(merged.dependencies, item.dependencies);
    Object.assign(merged.devDependencies, item.devDependencies);
    Object.assign(merged.scripts, item.scripts);
    merged.serverExternalPackages.push(...item.serverExternalPackages);
    merged.layoutProviders.push(...item.layoutProviders);
    merged.globalStyleImports.push(...item.globalStyleImports);
    merged.postInstallNotes.push(...item.postInstallNotes);
    if (item.styledComponents) merged.styledComponents = true;
    if (item.vanillaExtract) merged.vanillaExtract = true;
    if (item.bundleAnalyzer) merged.bundleAnalyzer = true;

    for (const envVar of item.envVars) {
      if (!seenEnv.has(envVar.key)) {
        seenEnv.add(envVar.key);
        merged.envVars.push(envVar);
      }
    }
  }

  merged.serverExternalPackages = [...new Set(merged.serverExternalPackages)];
  merged.globalStyleImports = [...new Set(merged.globalStyleImports)];
  return merged;
}

export type IntegrationContributor = (
  config: NextBirzConfig,
  resolved: ResolvedPaths,
) => IntegrationContribution;
