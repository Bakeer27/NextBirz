import type { NextBirzConfig } from "@nextbirz/config";
import type { ResolvedPaths } from "@nextbirz/architecture";
import { contributeAuth } from "./auth.js";
import { contributeDatabase } from "./database.js";
import { contributeStateFormsApi } from "./state-forms-api.js";
import { contributeStylingAndUi } from "./styling.js";
import { contributeTestingLoggingDevtools } from "./testing-logging-devtools.js";
import { mergeContributions, type IntegrationContribution } from "./types.js";

export * from "./types.js";
export * from "./database.js";
export * from "./auth.js";
export * from "./styling.js";
export * from "./state-forms-api.js";
export * from "./testing-logging-devtools.js";

export function collectAllIntegrations(
  config: NextBirzConfig,
  resolved: ResolvedPaths,
): IntegrationContribution {
  return mergeContributions([
    contributeDatabase(config, resolved),
    contributeAuth(config, resolved),
    contributeStylingAndUi(config, resolved),
    contributeStateFormsApi(config, resolved),
    contributeTestingLoggingDevtools(config, resolved),
  ]);
}
