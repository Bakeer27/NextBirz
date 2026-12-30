import { z } from "zod";

/**
 * Validated environment configuration.
 * Keep real secrets in .env.local (ignored by git) and never expose server keys via NEXT_PUBLIC_.
 */
const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().min(1).optional(),
  BETTER_AUTH_SECRET: z.string().min(1).optional(),
  BETTER_AUTH_URL: z.string().min(1).optional(),
  NEXT_PUBLIC_APP_URL: z.string().min(1).optional(),
});

export const env = envSchema.parse(process.env);
export type Env = z.infer<typeof envSchema>;

/**
 * Asserts required server environment variables are configured before serving production traffic.
 */
export function assertServerEnv(): void {
  if (env.NODE_ENV !== "production") return;
  const required = ["DATABASE_URL","BETTER_AUTH_SECRET","BETTER_AUTH_URL"] as const;
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required production environment variables: ${missing.join(", ")}`);
  }
}
