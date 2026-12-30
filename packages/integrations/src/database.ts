import type { DatabaseProvider, NextBirzConfig } from "@nextbirz/config";
import type { ResolvedPaths } from "@nextbirz/architecture";
import { createEmptyContribution, type IntegrationContribution } from "./types.js";

function defaultDatabaseUrl(provider: DatabaseProvider): string {
  switch (provider) {
    case "postgresql":
      return "postgresql://postgres:postgres@localhost:5432/nextbirz_db?schema=public";
    case "mysql":
    case "mariadb":
      return "mysql://root:root@localhost:3306/nextbirz_db";
    case "sqlite":
      return "file:./dev.db";
    case "mongodb":
      return "mongodb://localhost:27017/nextbirz_db";
    case "mssql":
      return "sqlserver://localhost:1433;database=nextbirz_db;user=sa;password=YourStrong!Passw0rd;encrypt=true;trustServerCertificate=true";
    default:
      return "";
  }
}

export function contributeDatabase(
  config: NextBirzConfig,
  resolved: ResolvedPaths,
): IntegrationContribution {
  const out = createEmptyContribution();
  const { provider, orm } = config.database;
  if (provider === "none") return out;

  const isTs = config.project.language === "typescript";
  const ext = resolved.ext;
  const dbDir = resolved.dirs.db;

  out.envVars.push({
    key: "DATABASE_URL",
    value: defaultDatabaseUrl(provider),
    comment: `${provider} database connection string`,
  });

  if (orm === "prisma") {
    const isMongo = provider === "mongodb";
    const prismaProvider = provider === "mariadb" ? "mysql" : provider === "mssql" ? "sqlserver" : provider;

    if (isMongo) {
      out.dependencies["@prisma/client"] = "^6.10.0";
      out.devDependencies["prisma"] = "^6.10.0";
      out.serverExternalPackages.push("@prisma/client");

      out.files["prisma/schema.prisma"] = `generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "mongodb"
  url      = env("DATABASE_URL")
}

model User {
  id        String   @id @default(auto()) @map("_id") @db.ObjectId
  email     String   @unique
  name      String?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
`;
      out.files[`${dbDir}/prisma.${ext}`] = isTs
        ? `import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
`
        : `import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis;

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
`;
      out.scripts["db:generate"] = "prisma generate";
      out.scripts["db:push"] = "prisma db push";
      out.scripts["db:studio"] = "prisma studio";
      out.postInstallNotes.push("Run `npx prisma generate` and `npx prisma db push` for MongoDB.");
      return out;
    }

    // Prisma 7 standard setup with prisma.config.ts and SQL driver adapter
    out.dependencies["@prisma/client"] = "^7.0.0";
    out.devDependencies["prisma"] = "^7.0.0";
    out.devDependencies["dotenv"] = "^16.4.7";
    out.serverExternalPackages.push("@prisma/client");

    let adapterImport = "";
    let adapterInit = "";
    if (provider === "postgresql") {
      out.dependencies["@prisma/adapter-pg"] = "^7.0.0";
      out.dependencies["pg"] = "^8.14.1";
      if (isTs) out.devDependencies["@types/pg"] = "^8.11.11";
      out.serverExternalPackages.push("pg");
      adapterImport = `import { PrismaPg } from "@prisma/adapter-pg";`;
      adapterInit = `const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL ?? "" });`;
    } else if (provider === "mysql" || provider === "mariadb") {
      out.dependencies["@prisma/adapter-mariadb"] = "^7.0.0";
      out.dependencies["mariadb"] = "^3.4.2";
      out.serverExternalPackages.push("mariadb");
      adapterImport = `import { PrismaMariaDb } from "@prisma/adapter-mariadb";`;
      adapterInit = `const adapter = new PrismaMariaDb(process.env.DATABASE_URL ?? "");`;
    } else if (provider === "sqlite") {
      out.dependencies["@prisma/adapter-better-sqlite3"] = "^7.0.0";
      out.dependencies["better-sqlite3"] = "^11.9.1";
      if (isTs) out.devDependencies["@types/better-sqlite3"] = "^7.6.13";
      out.serverExternalPackages.push("better-sqlite3");
      adapterImport = `import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";`;
      adapterInit = `const adapter = new PrismaBetterSqlite3({ url: process.env.DATABASE_URL ?? "file:./dev.db" });`;
    } else if (provider === "mssql") {
      out.dependencies["@prisma/adapter-mssql"] = "^7.0.0";
      out.dependencies["mssql"] = "^11.0.1";
      out.serverExternalPackages.push("mssql");
      adapterImport = `import { PrismaMssql } from "@prisma/adapter-mssql";`;
      adapterInit = `const adapter = new PrismaMssql(process.env.DATABASE_URL ?? "");`;
    }

    out.files[`prisma.config.${ext}`] = `import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
`;

    out.files["prisma/schema.prisma"] = `generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "${prismaProvider}"
}

model User {
  id        String   @id @default(cuid())
  email     String   @unique
  name      String?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
`;

    out.files[`${dbDir}/prisma.${ext}`] = isTs
      ? `import { PrismaClient } from "@prisma/client";
${adapterImport}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient(): PrismaClient {
  ${adapterInit}
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
`
      : `import { PrismaClient } from "@prisma/client";
${adapterImport}

const globalForPrisma = globalThis;

function createPrismaClient() {
  ${adapterInit}
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
`;

    out.scripts["db:generate"] = "prisma generate";
    out.scripts["db:migrate"] = "prisma migrate dev";
    out.scripts["db:push"] = "prisma db push";
    out.scripts["db:studio"] = "prisma studio";
    out.postInstallNotes.push("Run `npx prisma generate` and `npx prisma migrate dev --name init` to initialize your database.");
    return out;
  }

  if (orm === "drizzle") {
    out.dependencies["drizzle-orm"] = "^0.41.0";
    out.devDependencies["drizzle-kit"] = "^0.30.6";
    out.devDependencies["dotenv"] = "^16.4.7";
    if (isTs) out.devDependencies["tsx"] = "^4.19.3";

    const dialect = provider === "postgresql" ? "postgresql" : provider === "sqlite" ? "sqlite" : "mysql";

    out.files[`drizzle.config.${ext}`] = `import "dotenv/config";
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./${dbDir}/schema.${ext}",
  out: "./${dbDir}/migrations",
  dialect: "${dialect}",
  dbCredentials: {
    url: process.env.DATABASE_URL${isTs ? "!" : ""},
  },
  verbose: true,
  strict: true,
});
`;

    if (provider === "postgresql") {
      out.dependencies["postgres"] = "^3.4.5";
      out.serverExternalPackages.push("postgres");
      out.files[`${dbDir}/schema.${ext}`] = `import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
`;
      out.files[`${dbDir}/index.${ext}`] = `import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL ?? "";
const client = postgres(connectionString, { prepare: false });

export const db = drizzle(client, { schema });
`;
    } else if (provider === "mysql" || provider === "mariadb") {
      out.dependencies["mysql2"] = "^3.14.0";
      out.serverExternalPackages.push("mysql2");
      out.files[`${dbDir}/schema.${ext}`] = `import { mysqlTable, serial, varchar, timestamp } from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 255 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
`;
      out.files[`${dbDir}/index.${ext}`] = `import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "./schema";

const pool = mysql.createPool(process.env.DATABASE_URL ?? "");
export const db = drizzle(pool, { schema, mode: "default" });
`;
    } else if (provider === "sqlite") {
      out.dependencies["better-sqlite3"] = "^11.9.1";
      if (isTs) out.devDependencies["@types/better-sqlite3"] = "^7.6.13";
      out.serverExternalPackages.push("better-sqlite3");
      out.files[`${dbDir}/schema.${ext}`] = `import { sqliteTable, integer, text } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull().unique(),
  name: text("name"),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
});
`;
      out.files[`${dbDir}/index.${ext}`] = `import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";

const dbPath = (process.env.DATABASE_URL ?? "file:./dev.db").replace(/^file:/, "");
const sqlite = new Database(dbPath);

export const db = drizzle(sqlite, { schema });
`;
    }

    out.scripts["db:generate"] = "drizzle-kit generate";
    out.scripts["db:migrate"] = "drizzle-kit migrate";
    out.scripts["db:push"] = "drizzle-kit push";
    out.scripts["db:studio"] = "drizzle-kit studio";
    out.postInstallNotes.push("Run `db:generate` and `db:migrate` to apply Drizzle migrations.");
    return out;
  }

  if (orm === "mongoose") {
    out.dependencies["mongoose"] = "^8.12.0";
    out.serverExternalPackages.push("mongoose");

    out.files[`${dbDir}/mongoose.${ext}`] = isTs
      ? `import mongoose from "mongoose";

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

const globalForMongoose = globalThis as unknown as { mongooseCache?: MongooseCache };
const cached: MongooseCache = globalForMongoose.mongooseCache ?? { conn: null, promise: null };
globalForMongoose.mongooseCache = cached;

export async function connectToDatabase(): Promise<typeof mongoose> {
  if (cached.conn) return cached.conn;

  const uri = process.env.DATABASE_URL;
  if (!uri) {
    throw new Error("DATABASE_URL environment variable is not defined.");
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(uri, { bufferCommands: false });
  }
  cached.conn = await cached.promise;
  return cached.conn;
}
`
      : `import mongoose from "mongoose";

const cached = globalThis.mongooseCache ?? { conn: null, promise: null };
globalThis.mongooseCache = cached;

export async function connectToDatabase() {
  if (cached.conn) return cached.conn;

  const uri = process.env.DATABASE_URL;
  if (!uri) {
    throw new Error("DATABASE_URL environment variable is not defined.");
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(uri, { bufferCommands: false });
  }
  cached.conn = await cached.promise;
  return cached.conn;
}
`;

    out.files[`${dbDir}/models/user.model.${ext}`] = isTs
      ? `import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, trim: true },
  },
  { timestamps: true },
);

export type UserDocument = InferSchemaType<typeof userSchema>;

export const UserModel: Model<UserDocument> =
  (mongoose.models.User as Model<UserDocument> | undefined) ??
  mongoose.model<UserDocument>("User", userSchema);
`
      : `import mongoose, { Schema } from "mongoose";

const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, trim: true },
  },
  { timestamps: true },
);

export const UserModel = mongoose.models.User ?? mongoose.model("User", userSchema);
`;
    return out;
  }

  if (orm === "typeorm") {
    out.dependencies["typeorm"] = "^0.3.21";
    out.dependencies["reflect-metadata"] = "^0.2.2";
    out.serverExternalPackages.push("typeorm");

    let driverType = "postgres";
    if (provider === "postgresql") {
      out.dependencies["pg"] = "^8.14.1";
      out.serverExternalPackages.push("pg");
      driverType = "postgres";
    } else if (provider === "mysql" || provider === "mariadb") {
      out.dependencies["mysql2"] = "^3.14.0";
      out.serverExternalPackages.push("mysql2");
      driverType = provider;
    } else if (provider === "sqlite") {
      out.dependencies["better-sqlite3"] = "^11.9.1";
      out.serverExternalPackages.push("better-sqlite3");
      driverType = "better-sqlite3";
    } else if (provider === "mongodb") {
      out.dependencies["mongodb"] = "^6.15.0";
      out.serverExternalPackages.push("mongodb");
      driverType = "mongodb";
    } else if (provider === "mssql") {
      out.dependencies["mssql"] = "^11.0.1";
      out.serverExternalPackages.push("mssql");
      driverType = "mssql";
    }

    out.files[`${dbDir}/data-source.${ext}`] = `import "reflect-metadata";
import { DataSource } from "typeorm";

export const AppDataSource = new DataSource({
  type: "${driverType}",
  ${driverType === "better-sqlite3" ? 'database: (process.env.DATABASE_URL ?? "dev.db").replace(/^file:/, ""),' : 'url: process.env.DATABASE_URL,'}
  synchronize: process.env.NODE_ENV !== "production",
  logging: false,
  entities: [],
});

export async function getDataSource() {
  if (!AppDataSource.isInitialized) {
    await AppDataSource.initialize();
  }
  return AppDataSource;
}
`;
    return out;
  }

  if (orm === "native") {
    if (provider === "postgresql") {
      out.dependencies["pg"] = "^8.14.1";
      if (isTs) out.devDependencies["@types/pg"] = "^8.11.11";
      out.serverExternalPackages.push("pg");
      out.files[`${dbDir}/client.${ext}`] = `import { Pool } from "pg";

export const dbPool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export async function query${isTs ? "<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<T[]>" : "(text, params)"} {
  const result = await dbPool.query(text, params);
  return result.rows${isTs ? " as T[]" : ""};
}
`;
    } else if (provider === "mysql" || provider === "mariadb") {
      out.dependencies["mysql2"] = "^3.14.0";
      out.serverExternalPackages.push("mysql2");
      out.files[`${dbDir}/client.${ext}`] = `import mysql from "mysql2/promise";

export const dbPool = mysql.createPool(process.env.DATABASE_URL ?? "");
`;
    } else if (provider === "sqlite") {
      out.dependencies["better-sqlite3"] = "^11.9.1";
      if (isTs) out.devDependencies["@types/better-sqlite3"] = "^7.6.13";
      out.serverExternalPackages.push("better-sqlite3");
      out.files[`${dbDir}/client.${ext}`] = `import Database from "better-sqlite3";

const dbPath = (process.env.DATABASE_URL ?? "file:./dev.db").replace(/^file:/, "");
export const db = new Database(dbPath);
`;
    } else if (provider === "mongodb") {
      out.dependencies["mongodb"] = "^6.15.0";
      out.serverExternalPackages.push("mongodb");
      out.files[`${dbDir}/client.${ext}`] = `import { MongoClient } from "mongodb";

const uri = process.env.DATABASE_URL ?? "mongodb://localhost:27017/nextbirz_db";
const client = new MongoClient(uri);
export const mongoClientPromise = client.connect();
`;
    } else if (provider === "mssql") {
      out.dependencies["mssql"] = "^11.0.1";
      out.serverExternalPackages.push("mssql");
      out.files[`${dbDir}/client.${ext}`] = `import sql from "mssql";

export async function getSqlPool() {
  return sql.connect(process.env.DATABASE_URL ?? "");
}
`;
    }
  }

  return out;
}
