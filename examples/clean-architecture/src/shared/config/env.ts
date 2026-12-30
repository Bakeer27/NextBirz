import { z } from "zod";

/**
 * Validated environment configuration.
 * Keep real secrets in .env.local (ignored by git) and never expose server keys via NEXT_PUBLIC_.
 */
const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().min(1).optional(),
  AUTH_SECRET: z.string().min(1).optional(),
  AUTH_GITHUB_ID: z.string().min(1).optional(),
  AUTH_GITHUB_SECRET: z.string().min(1).optional(),
});

export const env = envSchema.parse(process.env);
export type Env = z.infer<typeof envSchema>;

/**
 * Asserts required server environment variables are configured before serving production traffic.
 */
export function assertServerEnv(): void {
  if (env.NODE_ENV !== "production") return;
  const required = ["DATABASE_URL","AUTH_SECRET","AUTH_GITHUB_ID","AUTH_GITHUB_SECRET"] as const;
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required production environment variables: ${missing.join(", ")}`);
  }
}
