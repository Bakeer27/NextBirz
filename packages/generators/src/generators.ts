import type { NextBirzConfig } from "@nextbirz/config";
import {
  formatFileName,
  resolveArchitecturePaths,
  toCamelCase,
  toImportPath,
  toKebabCase,
  toPascalCase,
  type ResolvedPaths,
} from "@nextbirz/architecture";
import { VirtualFileSystem, type FlushResult } from "@nextbirz/core";

export type GeneratorKind =
  | "module"
  | "component"
  | "hook"
  | "service"
  | "schema"
  | "page"
  | "api"
  | "test";

export interface GeneratorOptions {
  feature?: string;
  client?: boolean;
  dryRun?: boolean;
  overwrite?: boolean;
}

export interface GeneratorResult {
  kind: GeneratorKind;
  name: string;
  files: Record<string, string>;
  flush: FlushResult;
}

/**
 * Validates a generator entity/module/file name and blocks path traversal or unsafe characters.
 */
export function assertSafeGeneratorName(name: string, label = "name"): string {
  const trimmed = name.trim();
  if (
    !trimmed ||
    trimmed.includes("\0") ||
    trimmed.includes("..") ||
    trimmed.includes("/") ||
    trimmed.includes("\\") ||
    /^[a-zA-Z]:/.test(trimmed) ||
    !/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(trimmed)
  ) {
    throw new Error(
      `Invalid ${label} "${name}". Use letters, numbers, hyphens, dots, or underscores without path traversal.`,
    );
  }
  return trimmed;
}

/**
 * Validates a Next.js route path (e.g. "dashboard/settings", "(auth)/login", "users/[id]")
 * while rejecting path traversal (".."), backslashes, absolute paths, and null bytes.
 */
export function assertSafeRoutePath(routePath: string): string {
  const trimmed = routePath.trim();
  if (
    !trimmed ||
    trimmed.includes("\0") ||
    trimmed.includes("\\") ||
    trimmed.includes("..") ||
    trimmed.startsWith("/") ||
    trimmed.endsWith("/") ||
    /^[a-zA-Z]:/.test(trimmed)
  ) {
    throw new Error(
      `Invalid route path "${routePath}". Use relative route segments without path traversal.`,
    );
  }
  const segments = trimmed.split("/").filter(Boolean);
  if (segments.length === 0) {
    throw new Error(`Invalid route path "${routePath}".`);
  }
  for (const seg of segments) {
    const validStatic = /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(seg);
    const validGroup = /^\([a-zA-Z0-9_-]+\)$/.test(seg);
    const validDynamic = /^\[(?:\.\.\.)?[a-zA-Z0-9_-]+\]$/.test(seg);
    if (!validStatic && !validGroup && !validDynamic) {
      throw new Error(`Invalid route segment "${seg}" in "${routePath}".`);
    }
  }
  return trimmed;
}

function renderSchemaContent(config: NextBirzConfig, rawName: string): string {
  const isTs = config.project.language === "typescript";
  const baseName = toPascalCase(rawName.replace(/Schema$/i, ""));
  const schemaVar = `${toCamelCase(baseName)}Schema`;
  const createVar = `create${baseName}Schema`;

  if (config.forms.validation === "zod") {
    return `import { z } from "zod";

export const ${schemaVar} = z.object({
  id: z.string().min(1),
  name: z.string().min(1, "Name is required"),
  createdAt: z.date().optional(),
});

export const ${createVar} = ${schemaVar}.omit({ id: true, createdAt: true });
${
  isTs
    ? `
export type ${baseName}Dto = z.infer<typeof ${schemaVar}>;
export type Create${baseName}Input = z.infer<typeof ${createVar}>;
`
    : ""
}`;
  }

  if (config.forms.validation === "valibot") {
    return `import * as v from "valibot";

export const ${schemaVar} = v.object({
  id: v.pipe(v.string(), v.minLength(1)),
  name: v.pipe(v.string(), v.minLength(1)),
});

export const ${createVar} = v.pick(${schemaVar}, ["name"]);
${
  isTs
    ? `
export type ${baseName}Dto = v.InferOutput<typeof ${schemaVar}>;
export type Create${baseName}Input = v.InferOutput<typeof ${createVar}>;
`
    : ""
}`;
  }

  if (config.forms.validation === "yup") {
    return `import * as yup from "yup";

export const ${schemaVar} = yup.object({
  id: yup.string().required(),
  name: yup.string().required(),
});

export const ${createVar} = yup.object({
  name: yup.string().required(),
});
${
  isTs
    ? `
export type ${baseName}Dto = yup.InferType<typeof ${schemaVar}>;
export type Create${baseName}Input = yup.InferType<typeof ${createVar}>;
`
    : ""
}`;
  }

  if (isTs) {
    return `export interface ${baseName}Dto {
  id: string;
  name: string;
  createdAt?: Date;
}

export type Create${baseName}Input = Omit<${baseName}Dto, "id" | "createdAt">;
`;
  }

  return `export function validate${baseName}(input) {
  if (!input || typeof input.name !== "string" || input.name.trim().length === 0) {
    throw new Error("Invalid ${baseName}: name is required.");
  }
  return { name: input.name.trim() };
}
`;
}

function renderServiceContent(
  config: NextBirzConfig,
  resolved: ResolvedPaths,
  rawName: string,
): string {
  const isTs = config.project.language === "typescript";
  const entity = toPascalCase(rawName.replace(/Service$/i, ""));
  const entityCamel = toCamelCase(entity);
  const serviceName = `${entity}Service`;
  const dbImport = toImportPath(resolved, resolved.importDirs.db);
  const orm = config.database.orm;

  if (orm === "prisma") {
    return `import { prisma } from "${dbImport}/prisma";

/**
 * Prisma-backed service for ${entity}.
 * Add a \`model ${entity}\` to prisma/schema.prisma and run \`prisma generate\`.
 */
export class ${serviceName} {
  async list() {
    // Example Prisma query — replace \`user\` with \`${entityCamel}\` once added to schema.prisma
    return prisma.user.findMany({ orderBy: { createdAt: "desc" } });
  }

  async findById(id${isTs ? ": string" : ""}) {
    return prisma.user.findUnique({ where: { id } });
  }
}

export const ${entityCamel}Service = new ${serviceName}();
`;
  }

  if (orm === "drizzle") {
    return `import { eq } from "drizzle-orm";
import { db } from "${dbImport}";
import { users } from "${dbImport}/schema";

/**
 * Drizzle ORM-backed service for ${entity}.
 * Define your \`${entityCamel}\` table in ${resolved.dirs.db}/schema.${resolved.ext}.
 */
export class ${serviceName} {
  async list() {
    return db.select().from(users);
  }

  async findById(id${isTs ? ": number" : ""}) {
    const rows = await db.select().from(users).where(eq(users.id, id));
    return rows[0] ?? null;
  }
}

export const ${entityCamel}Service = new ${serviceName}();
`;
  }

  if (orm === "mongoose") {
    return `import { connectToDatabase } from "${dbImport}/mongoose";
import { UserModel } from "${dbImport}/models/user.model";

/**
 * Mongoose-backed service for ${entity}.
 */
export class ${serviceName} {
  async list() {
    await connectToDatabase();
    return UserModel.find().lean();
  }

  async findById(id${isTs ? ": string" : ""}) {
    await connectToDatabase();
    return UserModel.findById(id).lean();
  }
}

export const ${entityCamel}Service = new ${serviceName}();
`;
  }

  if (orm === "typeorm") {
    return `import { getDataSource } from "${dbImport}/data-source";

/**
 * TypeORM-backed service for ${entity}.
 */
export class ${serviceName} {
  async list() {
    const dataSource = await getDataSource();
    return dataSource.query("SELECT 1 AS ok");
  }
}

export const ${entityCamel}Service = new ${serviceName}();
`;
  }

  // Native driver or no database
  return `${
    isTs
      ? `export interface ${entity}Record {
  id: string;
  name: string;
}

`
      : ""
  }export class ${serviceName} {
  private readonly items${isTs ? `: ${entity}Record[]` : ""} = [];

  async list()${isTs ? `: Promise<${entity}Record[]>` : ""} {
    return [...this.items];
  }

  async create(name${isTs ? ": string" : ""})${isTs ? `: Promise<${entity}Record>` : ""} {
    const record = { id: crypto.randomUUID(), name };
    this.items.push(record);
    return record;
  }
}

export const ${entityCamel}Service = new ${serviceName}();
`;
}

function renderComponentContent(
  config: NextBirzConfig,
  rawName: string,
  client = false,
): string {
  const isTs = config.project.language === "typescript";
  const compName = toPascalCase(rawName);
  const useTailwind = config.styling.framework === "tailwind";
  const directive = client ? `"use client";\n\n` : "";

  const propsType = isTs
    ? `export interface ${compName}Props {\n  title?: string;\n}\n\n`
    : "";
  const sig = isTs
    ? `export function ${compName}({ title = "${compName}" }: ${compName}Props)`
    : `export function ${compName}({ title = "${compName}" })`;

  return `${directive}${propsType}${sig} {
  return (
    <section${useTailwind ? ' className="rounded-lg border border-neutral-200 p-4 dark:border-neutral-800"' : ""}>
      <h2${useTailwind ? ' className="text-lg font-semibold"' : ""}>{title}</h2>
    </section>
  );
}
`;
}

function renderHookContent(config: NextBirzConfig, rawName: string): string {
  const isTs = config.project.language === "typescript";
  const hookName = rawName.startsWith("use")
    ? `use${toPascalCase(rawName.slice(3))}`
    : `use${toPascalCase(rawName)}`;
  const resource = toKebabCase(hookName.replace(/^use/, ""));

  if (config.stateManagement.server === "tanstack-query") {
    return `"use client";

import { useQuery } from "@tanstack/react-query";

export function ${hookName}() {
  return useQuery({
    queryKey: ["${resource}"],
    queryFn: async () => {
      const response = await fetch("/api/${resource}");
      if (!response.ok) throw new Error("Failed to fetch ${resource}");
      return response.json();
    },
  });
}
`;
  }

  if (config.stateManagement.server === "swr") {
    return `"use client";

import useSWR from "swr";

export function ${hookName}() {
  return useSWR("/api/${resource}");
}
`;
  }

  return `"use client";

import { useState } from "react";

export function ${hookName}(initialValue${isTs ? ": string" : ""} = "") {
  const [value, setValue] = useState(initialValue);
  return { value, setValue };
}
`;
}

function renderPageContent(config: NextBirzConfig, rawName: string): string {
  const pageTitle = toPascalCase(rawName);
  const useTailwind = config.styling.framework === "tailwind";

  return `export default function ${pageTitle}Page() {
  return (
    <main${useTailwind ? ' className="mx-auto max-w-4xl px-6 py-12"' : ""}>
      <h1${useTailwind ? ' className="text-3xl font-bold tracking-tight"' : ""}>${pageTitle}</h1>
      <p${useTailwind ? ' className="mt-2 text-neutral-600 dark:text-neutral-400"' : ""}>
        Generated by NextBirz.
      </p>
    </main>
  );
}
`;
}

function renderApiRouteContent(
  config: NextBirzConfig,
  resolved: ResolvedPaths,
  rawName: string,
): string {
  const isTs = config.project.language === "typescript";
  const resource = toKebabCase(rawName);
  const hasAuth = config.authentication.provider !== "none";
  const authImport = toImportPath(resolved, resolved.importDirs.auth);

  const authImportLine = hasAuth ? `import { requireAuth } from "${authImport}/guard";\n` : "";
  const authCheckGet = hasAuth
    ? `  try {
    await requireAuth();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
`
    : "";
  const authCheckPost = hasAuth
    ? `  let actor${isTs ? ": { userId: string }" : ""};
  try {
    actor = await requireAuth();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
`
    : "";
  const actorField = hasAuth ? "createdBy: actor.userId, " : "";

  const jsonParseBlock = `  let body${isTs ? ": unknown" : ""};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
  }`;

  if (config.forms.validation === "zod") {
    return `import { NextResponse${isTs ? ", type NextRequest" : ""} } from "next/server";
import { z } from "zod";
${authImportLine}
const createPayloadSchema = z.object({
  name: z.string().trim().min(1).max(120),
});

export async function GET() {
${authCheckGet}  return NextResponse.json({ resource: "${resource}", items: [] });
}

export async function POST(request${isTs ? ": NextRequest" : ""}) {
${authCheckPost}${jsonParseBlock}
  const parsed = createPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }
  return NextResponse.json({ ${actorField}created: parsed.data }, { status: 201 });
}
`;
  }

  if (config.forms.validation === "valibot") {
    return `import { NextResponse${isTs ? ", type NextRequest" : ""} } from "next/server";
import * as v from "valibot";
${authImportLine}
const createPayloadSchema = v.object({
  name: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(120)),
});

export async function GET() {
${authCheckGet}  return NextResponse.json({ resource: "${resource}", items: [] });
}

export async function POST(request${isTs ? ": NextRequest" : ""}) {
${authCheckPost}${jsonParseBlock}
  const parsed = v.safeParse(createPayloadSchema, body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }
  return NextResponse.json({ ${actorField}created: parsed.output }, { status: 201 });
}
`;
  }

  if (config.forms.validation === "yup") {
    return `import { NextResponse${isTs ? ", type NextRequest" : ""} } from "next/server";
import * as yup from "yup";
${authImportLine}
const createPayloadSchema = yup.object({
  name: yup.string().trim().min(1).max(120).required(),
});

export async function GET() {
${authCheckGet}  return NextResponse.json({ resource: "${resource}", items: [] });
}

export async function POST(request${isTs ? ": NextRequest" : ""}) {
${authCheckPost}${jsonParseBlock}
  try {
    const validated = await createPayloadSchema.validate(body, { stripUnknown: true });
    return NextResponse.json({ ${actorField}created: validated }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }
}
`;
  }

  return `import { NextResponse${isTs ? ", type NextRequest" : ""} } from "next/server";
${authImportLine}
export async function GET() {
${authCheckGet}  return NextResponse.json({ resource: "${resource}", items: [] });
}

export async function POST(request${isTs ? ": NextRequest" : ""}) {
${authCheckPost}${jsonParseBlock}
  const name =
    body && typeof body === "object" && "name" in body && typeof body.name === "string"
      ? body.name.trim()
      : "";
  if (!name || name.length > 120) {
    return NextResponse.json({ error: "Validation failed: name (1-120 chars) is required." }, { status: 400 });
  }
  return NextResponse.json({ ${actorField}created: { name } }, { status: 201 });
}
`;
}

function renderModuleActionsContent(
  config: NextBirzConfig,
  resolved: ResolvedPaths,
  modPascal: string,
): string {
  const isTs = config.project.language === "typescript";
  const hasAuth = config.authentication.provider !== "none";
  const authImport = toImportPath(resolved, resolved.importDirs.auth);
  const authImportLine = hasAuth ? `import { requireAuth } from "${authImport}/guard";\n` : "";
  const authGuardLine = hasAuth ? `  await requireAuth();\n` : "";

  if (config.forms.validation === "zod") {
    return `"use server";

import { z } from "zod";
${authImportLine}
const create${modPascal}InputSchema = z.object({
  name: z.string().trim().min(1).max(120),
});

export async function list${modPascal}Action() {
${authGuardLine}  return [];
}

export async function create${modPascal}Action(input${isTs ? ": unknown" : ""}) {
${authGuardLine}  const parsed = create${modPascal}InputSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error("Validation failed");
  }
  return { id: crypto.randomUUID(), ...parsed.data };
}
`;
  }

  return `"use server";
${authImportLine}
export async function list${modPascal}Action() {
${authGuardLine}  return [];
}

export async function create${modPascal}Action(input${isTs ? ": { name?: unknown }" : ""}) {
${authGuardLine}  const name = typeof input?.name === "string" ? input.name.trim() : "";
  if (!name || name.length > 120) {
    throw new Error("Validation failed: name is required");
  }
  return { id: crypto.randomUUID(), name };
}
`;
}

function renderTestContent(config: NextBirzConfig, rawName: string): string {
  const subject = toPascalCase(rawName);
  if (config.testing.unit === "vitest") {
    return `import { describe, expect, it } from "vitest";

describe("${subject}", () => {
  it("behaves as expected", () => {
    expect("${subject}").toBeTruthy();
  });
});
`;
  }

  return `describe("${subject}", () => {
  it("behaves as expected", () => {
    expect("${subject}").toBeTruthy();
  });
});
`;
}

export function planCodeGeneration(
  config: NextBirzConfig,
  kind: GeneratorKind,
  rawName: string,
  options: GeneratorOptions = {},
): VirtualFileSystem {
  // Validate user-supplied names and routes before building any file paths
  if (kind === "page" || kind === "api") {
    assertSafeRoutePath(rawName);
  } else {
    assertSafeGeneratorName(rawName, kind);
  }
  if (options.feature !== undefined) {
    assertSafeGeneratorName(options.feature, "feature");
  }

  const resolved = resolveArchitecturePaths(config);
  const vfs = new VirtualFileSystem();
  const ext = resolved.ext;
  const jsxExt = resolved.jsxExt;
  const naming = config.architecture.namingConvention;
  const formatted = formatFileName(rawName, naming);
  const featureName = options.feature ? toKebabCase(options.feature) : undefined;

  switch (kind) {
    case "component": {
      const baseDir = featureName
        ? `${resolved.dirs.features}/${featureName}/components`
        : resolved.dirs.sharedComponents;
      vfs.addFile(`${baseDir}/${formatted}.${jsxExt}`, renderComponentContent(config, rawName, options.client));
      break;
    }
    case "hook": {
      const hookFile = formatFileName(
        rawName.startsWith("use") ? rawName : `use-${rawName}`,
        naming,
      );
      const baseDir = featureName
        ? `${resolved.dirs.features}/${featureName}/hooks`
        : resolved.dirs.hooks;
      vfs.addFile(`${baseDir}/${hookFile}.${ext}`, renderHookContent(config, rawName));
      break;
    }
    case "service": {
      const baseDir = featureName
        ? `${resolved.dirs.features}/${featureName}/services`
        : resolved.dirs.services;
      vfs.addFile(`${baseDir}/${formatted}.${ext}`, renderServiceContent(config, resolved, rawName));
      break;
    }
    case "schema": {
      const baseDir = featureName
        ? `${resolved.dirs.features}/${featureName}/schemas`
        : resolved.dirs.schemas;
      vfs.addFile(`${baseDir}/${formatted}.${ext}`, renderSchemaContent(config, rawName));
      break;
    }
    case "page": {
      const routeSegment = rawName
        .split("/")
        .map((seg) => (seg.startsWith("(") || seg.startsWith("[") ? seg : toKebabCase(seg)))
        .join("/");
      vfs.addFile(`${resolved.dirs.app}/${routeSegment}/page.${jsxExt}`, renderPageContent(config, rawName.split("/").pop() ?? rawName));
      break;
    }
    case "api": {
      const routeSegment = rawName.split("/").map((seg) => toKebabCase(seg)).join("/");
      vfs.addFile(
        `${resolved.dirs.app}/api/${routeSegment}/route.${ext}`,
        renderApiRouteContent(config, resolved, rawName),
      );
      break;
    }
    case "test": {
      vfs.addFile(`__tests__/${formatted}.test.${ext}`, renderTestContent(config, rawName));
      break;
    }
    case "module": {
      const modKebab = toKebabCase(rawName);
      const modPascal = toPascalCase(rawName);
      const layers = config.architecture.featureLayers;
      const preset = config.architecture.preset;
      const isTs = config.project.language === "typescript";

      if (preset === "clean-architecture") {
        vfs.addFile(
          `${resolved.dirs.domain}/entities/${modKebab}.${ext}`,
          isTs
            ? `export interface ${modPascal} {\n  id: string;\n  name: string;\n  createdAt: Date;\n}\n`
            : `export function create${modPascal}(id, name) {\n  return { id, name, createdAt: new Date() };\n}\n`,
        );
        vfs.addFile(
          `${resolved.dirs.domain}/repositories/${modKebab}.repository.${ext}`,
          isTs
            ? `import type { ${modPascal} } from "../entities/${modKebab}";\n\nexport interface ${modPascal}Repository {\n  list(): Promise<${modPascal}[]>;\n}\n`
            : `// Repository contract for ${modPascal}\n`,
        );
        vfs.addFile(
          `${resolved.dirs.application}/services/${modKebab}.service.${ext}`,
          renderServiceContent(config, resolved, `${modPascal}Service`),
        );
        vfs.addFile(
          `${resolved.dirs.application}/schemas/${modKebab}.schema.${ext}`,
          renderSchemaContent(config, `${modPascal}Schema`),
        );
        vfs.addFile(
          `${resolved.dirs.presentation}/components/${modKebab}-card.${jsxExt}`,
          renderComponentContent(config, `${modPascal}Card`),
        );
      } else {
        const rootDir =
          preset === "modular-monolith"
            ? `${resolved.dirs.modules}/${modKebab}`
            : `${resolved.dirs.features}/${modKebab}`;

        const exportsList: string[] = [];

        if (layers.includes("types") && isTs) {
          vfs.addFile(
            `${rootDir}/types/${modKebab}.types.ts`,
            `export interface ${modPascal} {\n  id: string;\n  name: string;\n}\n`,
          );
          exportsList.push(`export * from "./types/${modKebab}.types";`);
        }
        if (layers.includes("schemas")) {
          vfs.addFile(
            `${rootDir}/schemas/${modKebab}.schema.${ext}`,
            renderSchemaContent(config, `${modPascal}Schema`),
          );
          exportsList.push(`export * from "./schemas/${modKebab}.schema";`);
        }
        if (layers.includes("services")) {
          vfs.addFile(
            `${rootDir}/services/${modKebab}.service.${ext}`,
            renderServiceContent(config, resolved, `${modPascal}Service`),
          );
          exportsList.push(`export * from "./services/${modKebab}.service";`);
        }
        if (layers.includes("actions") && config.api.paradigms.includes("server-actions")) {
          vfs.addFile(
            `${rootDir}/actions/${modKebab}.actions.${ext}`,
            renderModuleActionsContent(config, resolved, modPascal),
          );
          exportsList.push(`export * from "./actions/${modKebab}.actions";`);
        }
        if (layers.includes("hooks")) {
          vfs.addFile(
            `${rootDir}/hooks/use-${modKebab}.${ext}`,
            renderHookContent(config, `use${modPascal}`),
          );
          exportsList.push(`export * from "./hooks/use-${modKebab}";`);
        }
        if (layers.includes("components")) {
          vfs.addFile(
            `${rootDir}/components/${modKebab}-card.${jsxExt}`,
            renderComponentContent(config, `${modPascal}Card`),
          );
          exportsList.push(`export * from "./components/${modKebab}-card";`);
        }

        if (config.architecture.barrelExports && exportsList.length > 0) {
          vfs.addFile(`${rootDir}/index.${ext}`, exportsList.join("\n") + "\n");
        }
      }
      break;
    }
  }

  return vfs;
}

export function runGenerator(
  config: NextBirzConfig,
  cwd: string,
  kind: GeneratorKind,
  rawName: string,
  options: GeneratorOptions = {},
): GeneratorResult {
  const vfs = planCodeGeneration(config, kind, rawName, options);
  const flush = vfs.flushToDisk(cwd, {
    dryRun: options.dryRun ?? false,
    overwrite: options.overwrite ?? false,
  });

  return {
    kind,
    name: rawName,
    files: vfs.toRecord(),
    flush,
  };
}
