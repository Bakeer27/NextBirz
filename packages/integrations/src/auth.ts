import type { NextBirzConfig } from "@nextbirz/config";
import { toImportPath, type ResolvedPaths } from "@nextbirz/architecture";
import { createEmptyContribution, type IntegrationContribution } from "./types.js";

export function contributeAuth(
  config: NextBirzConfig,
  resolved: ResolvedPaths,
): IntegrationContribution {
  const out = createEmptyContribution();
  const provider = config.authentication.provider;
  if (provider === "none") return out;

  const isTs = config.project.language === "typescript";
  const ext = resolved.ext;
  const jsxExt = resolved.jsxExt;
  const appDir = resolved.dirs.app;
  const authDir = resolved.dirs.auth;
  const authImport = toImportPath(resolved, resolved.importDirs.auth);
  const dbImport = toImportPath(resolved, resolved.importDirs.db);
  const proxyExport = resolved.proxyExportName;

  // Local in-memory rate limiter for auth endpoints (zero external dependencies).
  // For multi-instance production deployments, replace the Map store with a shared store.
  out.files[`${authDir}/rate-limit.${ext}`] = isTs
    ? `export interface RateLimitOptions {
  limit: number;
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

export function checkRateLimit(
  key: string,
  options: RateLimitOptions = { limit: 20, windowMs: 60_000 },
): RateLimitResult {
  const now = Date.now();
  const existing = buckets.get(key);

  // Prune expired entry or initialize a fresh window
  if (!existing || now >= existing.resetAt) {
    if (buckets.size > 10_000) {
      for (const [k, b] of buckets.entries()) {
        if (now >= b.resetAt) buckets.delete(k);
      }
    }
    buckets.set(key, { count: 1, resetAt: now + options.windowMs });
    return {
      allowed: true,
      remaining: Math.max(0, options.limit - 1),
      retryAfterSeconds: Math.ceil(options.windowMs / 1000),
    };
  }

  existing.count += 1;
  const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
  if (existing.count > options.limit) {
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  return {
    allowed: true,
    remaining: Math.max(0, options.limit - existing.count),
    retryAfterSeconds,
  };
}
`
    : `const buckets = new Map();

export function getClientIp(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

export function checkRateLimit(key, options = { limit: 20, windowMs: 60_000 }) {
  const now = Date.now();
  const existing = buckets.get(key);

  if (!existing || now >= existing.resetAt) {
    if (buckets.size > 10_000) {
      for (const [k, b] of buckets.entries()) {
        if (now >= b.resetAt) buckets.delete(k);
      }
    }
    buckets.set(key, { count: 1, resetAt: now + options.windowMs });
    return {
      allowed: true,
      remaining: Math.max(0, options.limit - 1),
      retryAfterSeconds: Math.ceil(options.windowMs / 1000),
    };
  }

  existing.count += 1;
  const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
  if (existing.count > options.limit) {
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  return {
    allowed: true,
    remaining: Math.max(0, options.limit - existing.count),
    retryAfterSeconds,
  };
}
`;

  if (provider === "better-auth") {
    out.dependencies["better-auth"] = "^1.4.0";
    out.envVars.push(
      { key: "BETTER_AUTH_SECRET", value: "replace-with-32-character-random-secret", comment: "Better Auth signing secret" },
      { key: "BETTER_AUTH_URL", value: "http://localhost:3000" },
      { key: "NEXT_PUBLIC_APP_URL", value: "http://localhost:3000" },
    );

    let adapterImports = "";
    let databaseConfig = "";

    if (config.database.orm === "prisma") {
      const baProvider =
        config.database.provider === "mariadb"
          ? "mysql"
          : config.database.provider === "postgresql"
            ? "postgresql"
            : config.database.provider === "sqlite"
              ? "sqlite"
              : "mysql";
      adapterImports = `import { prismaAdapter } from "better-auth/adapters/prisma";\nimport { prisma } from "${dbImport}/prisma";`;
      databaseConfig = `prismaAdapter(prisma, { provider: "${baProvider}" })`;
    } else if (config.database.orm === "drizzle") {
      out.dependencies["@better-auth/drizzle-adapter"] = "^1.4.0";
      const drProvider =
        config.database.provider === "postgresql"
          ? "pg"
          : config.database.provider === "sqlite"
            ? "sqlite"
            : "mysql";
      adapterImports = `import { drizzleAdapter } from "@better-auth/drizzle-adapter";\nimport { db } from "${dbImport}";`;
      databaseConfig = `drizzleAdapter(db, { provider: "${drProvider}" })`;
    } else if (config.database.provider === "sqlite") {
      out.dependencies["better-sqlite3"] = "^11.9.1";
      out.serverExternalPackages.push("better-sqlite3");
      adapterImports = `import Database from "better-sqlite3";`;
      databaseConfig = `new Database((process.env.DATABASE_URL ?? "file:./dev.db").replace(/^file:/, ""))`;
    } else if (config.database.provider === "mongodb") {
      out.dependencies["mongodb"] = "^6.15.0";
      out.dependencies["@better-auth/mongo-adapter"] = "^1.4.0";
      adapterImports = `import { MongoClient } from "mongodb";\nimport { mongodbAdapter } from "@better-auth/mongo-adapter";\n\nconst mongoClient = new MongoClient(process.env.DATABASE_URL ?? "mongodb://localhost:27017/nextbirz_db");`;
      databaseConfig = `mongodbAdapter(mongoClient.db())`;
    } else {
      out.dependencies["pg"] = "^8.14.1";
      adapterImports = `import { Pool } from "pg";`;
      databaseConfig = `new Pool({ connectionString: process.env.DATABASE_URL })`;
    }

    out.files[`${authDir}/auth.${ext}`] = `import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
${adapterImports}

export const auth = betterAuth({
  database: ${databaseConfig},
  emailAndPassword: {
    enabled: true,
  },
  plugins: [nextCookies()],
});
`;

    out.files[`${authDir}/auth-client.${ext}`] = `import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
});

export const { signIn, signUp, signOut, useSession } = authClient;
`;

    out.files[`${authDir}/guard.${ext}`] = isTs
      ? `import { headers } from "next/headers";
import { auth } from "./auth";

export interface AuthenticatedActor {
  userId: string;
  email?: string | null;
  role?: string;
}

/**
 * Server-side authentication guard for Route Handlers, Server Actions, and Server Components.
 * Always enforce authorization close to data — never rely solely on proxy.ts or middleware.ts.
 */
export async function requireAuth(): Promise<AuthenticatedActor> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    throw new Error("UNAUTHORIZED");
  }
  return {
    userId: session.user.id,
    email: session.user.email,
    role: (session.user as { role?: string }).role ?? "user",
  };
}

export function requireRole(actor: AuthenticatedActor, allowedRoles: string[]): void {
  if (!actor.role || !allowedRoles.includes(actor.role)) {
    throw new Error("FORBIDDEN");
  }
}
`
      : `import { headers } from "next/headers";
import { auth } from "./auth";

export async function requireAuth() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    throw new Error("UNAUTHORIZED");
  }
  return {
    userId: session.user.id,
    email: session.user.email,
    role: session.user.role ?? "user",
  };
}

export function requireRole(actor, allowedRoles) {
  if (!actor.role || !allowedRoles.includes(actor.role)) {
    throw new Error("FORBIDDEN");
  }
}
`;

    out.files[`${appDir}/api/auth/[...all]/route.${ext}`] = `import { NextResponse${isTs ? ", type NextRequest" : ""} } from "next/server";
import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "${authImport}/auth";
import { checkRateLimit, getClientIp } from "${authImport}/rate-limit";

const handlers = toNextJsHandler(auth);

export async function GET(request${isTs ? ": NextRequest" : ""}) {
  return handlers.GET(request);
}

export async function POST(request${isTs ? ": NextRequest" : ""}) {
  const limit = checkRateLimit(\`auth:\${getClientIp(request)}\`, { limit: 20, windowMs: 60_000 });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many authentication requests. Please try again later." },
      {
        status: 429,
        headers: {
          "Retry-After": String(limit.retryAfterSeconds),
          "X-RateLimit-Remaining": "0",
        },
      },
    );
  }
  return handlers.POST(request);
}
`;

    out.files[resolved.proxyFile] = `import { NextResponse${isTs ? ", type NextRequest" : ""} } from "next/server";

export function ${proxyExport}(request${isTs ? ": NextRequest" : ""}) {
  const sessionCookie =
    request.cookies.get("better-auth.session_token") ??
    request.cookies.get("__Secure-better-auth.session_token");

  if (!sessionCookie && request.nextUrl.pathname.startsWith("/dashboard")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
`;

    out.files[`${appDir}/(auth)/login/page.${jsxExt}`] = `"use client";

import { useState } from "react";
import { signIn } from "${authImport}/auth-client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState${isTs ? "<string | null>" : ""}(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e${isTs ? ": React.FormEvent<HTMLFormElement>" : ""}) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const result = await signIn.email({ email, password, callbackURL: "/dashboard" });
      if (result.error) {
        setError(result.error.message ?? "Sign in failed");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-50 px-4 py-12 dark:bg-zinc-950">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <a href="/" className="text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200">
          &larr; Back to home
        </a>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">
          Sign in to ${config.project.name}
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Enter your credentials to access your dashboard.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="email" className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Email address
            </label>
            <input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-transparent px-3.5 py-2.5 text-sm text-zinc-950 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:text-white dark:focus:border-zinc-300"
            />
          </div>
          <div>
            <label htmlFor="password" className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Password
            </label>
            <input
              id="password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-transparent px-3.5 py-2.5 text-sm text-zinc-950 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:text-white dark:focus:border-zinc-300"
            />
          </div>
          {error && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>
      </div>
    </main>
  );
}
`;

    out.files[`${appDir}/(dashboard)/dashboard/page.${jsxExt}`] = `import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "${authImport}/auth";

export default async function DashboardPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  return (
    <main className="min-h-screen bg-zinc-50 px-6 py-12 text-zinc-950 dark:bg-zinc-950 dark:text-zinc-50">
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center justify-between border-b border-zinc-200 pb-6 dark:border-zinc-800">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              Authenticated · Better Auth
            </span>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">Dashboard</h1>
          </div>
          <a
            href="/"
            className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-800 transition hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            &larr; Home
          </a>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Signed-in User</p>
            <p className="mt-2 text-lg font-semibold">{session.user.email}</p>
          </div>
          <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Protection Layer</p>
            <p className="mt-2 text-lg font-semibold">Server Component + ${resolved.proxyFile}</p>
          </div>
        </div>
      </div>
    </main>
  );
}
`;

    out.postInstallNotes.push("Run `npx @better-auth/cli generate` to generate Better Auth database tables.");
    return out;
  }

  if (provider === "authjs") {
    out.dependencies["next-auth"] = "^5.0.0-beta.25";
    out.envVars.push(
      { key: "AUTH_SECRET", value: "replace-with-openssl-rand-base64-32", comment: "Auth.js secret" },
      { key: "AUTH_GITHUB_ID", value: "" },
      { key: "AUTH_GITHUB_SECRET", value: "" },
    );

    out.files[`${authDir}/auth.${ext}`] = `import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [GitHub],
  pages: {
    signIn: "/login",
  },
});
`;

    out.files[`${authDir}/guard.${ext}`] = isTs
      ? `import { auth } from "./auth";

export interface AuthenticatedActor {
  userId: string;
  email?: string | null;
  role?: string;
}

/**
 * Server-side authentication guard for Route Handlers, Server Actions, and Server Components.
 * Always enforce authorization close to data — never rely solely on proxy.ts or middleware.ts.
 */
export async function requireAuth(): Promise<AuthenticatedActor> {
  const session = await auth();
  if (!session?.user) {
    throw new Error("UNAUTHORIZED");
  }
  return {
    userId: session.user.id ?? session.user.email ?? "unknown",
    email: session.user.email,
    role: (session.user as { role?: string }).role ?? "user",
  };
}

export function requireRole(actor: AuthenticatedActor, allowedRoles: string[]): void {
  if (!actor.role || !allowedRoles.includes(actor.role)) {
    throw new Error("FORBIDDEN");
  }
}
`
      : `import { auth } from "./auth";

export async function requireAuth() {
  const session = await auth();
  if (!session?.user) {
    throw new Error("UNAUTHORIZED");
  }
  return {
    userId: session.user.id ?? session.user.email ?? "unknown",
    email: session.user.email,
    role: session.user.role ?? "user",
  };
}

export function requireRole(actor, allowedRoles) {
  if (!actor.role || !allowedRoles.includes(actor.role)) {
    throw new Error("FORBIDDEN");
  }
}
`;

    out.files[`${appDir}/api/auth/[...nextauth]/route.${ext}`] = `import { NextResponse${isTs ? ", type NextRequest" : ""} } from "next/server";
import { handlers } from "${authImport}/auth";
import { checkRateLimit, getClientIp } from "${authImport}/rate-limit";

export const GET = handlers.GET;

export async function POST(request${isTs ? ": NextRequest" : ""}) {
  const limit = checkRateLimit(\`auth:\${getClientIp(request)}\`, { limit: 20, windowMs: 60_000 });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many authentication requests. Please try again later." },
      {
        status: 429,
        headers: {
          "Retry-After": String(limit.retryAfterSeconds),
          "X-RateLimit-Remaining": "0",
        },
      },
    );
  }
  return handlers.POST(request);
}
`;

    out.files[resolved.proxyFile] = `export { auth as ${proxyExport} } from "${authImport}/auth";

export const config = {
  matcher: ["/dashboard/:path*"],
};
`;

    out.files[`${appDir}/(auth)/login/page.${jsxExt}`] = `import { signIn } from "${authImport}/auth";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-50 px-4 py-12 dark:bg-zinc-950">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <a href="/" className="text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200">
          &larr; Back to home
        </a>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">
          Sign in to ${config.project.name}
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Authenticate with your OAuth provider via Auth.js.
        </p>
        <form
          className="mt-6"
          action={async () => {
            "use server";
            await signIn("github", { redirectTo: "/dashboard" });
          }}
        >
          <button
            type="submit"
            className="w-full rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
          >
            Continue with GitHub
          </button>
        </form>
      </div>
    </main>
  );
}
`;

    out.files[`${appDir}/(dashboard)/dashboard/page.${jsxExt}`] = `import { redirect } from "next/navigation";
import { auth } from "${authImport}/auth";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  return (
    <main className="min-h-screen bg-zinc-50 px-6 py-12 text-zinc-950 dark:bg-zinc-950 dark:text-zinc-50">
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center justify-between border-b border-zinc-200 pb-6 dark:border-zinc-800">
          <div>
            <span className="inline-flex items-center rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              Authenticated · Auth.js
            </span>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">Dashboard</h1>
          </div>
          <a
            href="/"
            className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-800 transition hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            &larr; Home
          </a>
        </div>

        <div className="mt-8 rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Signed-in Account</p>
          <p className="mt-2 text-lg font-semibold">{session.user.email ?? session.user.name}</p>
        </div>
      </div>
    </main>
  );
}
`;
    return out;
  }

  if (provider === "clerk") {
    out.dependencies["@clerk/nextjs"] = "^6.15.0";
    out.envVars.push(
      { key: "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", value: "pk_test_replace_me" },
      { key: "CLERK_SECRET_KEY", value: "sk_test_replace_me" },
    );

    out.files[`${authDir}/guard.${ext}`] = isTs
      ? `import { auth } from "@clerk/nextjs/server";

export interface AuthenticatedActor {
  userId: string;
  role?: string;
}

/**
 * Server-side authentication guard for Route Handlers, Server Actions, and Server Components.
 * Always enforce authorization close to data — never rely solely on proxy.ts or middleware.ts.
 */
export async function requireAuth(): Promise<AuthenticatedActor> {
  const { userId, orgRole } = await auth();
  if (!userId) {
    throw new Error("UNAUTHORIZED");
  }
  return { userId, role: orgRole ?? "user" };
}

export function requireRole(actor: AuthenticatedActor, allowedRoles: string[]): void {
  if (!actor.role || !allowedRoles.includes(actor.role)) {
    throw new Error("FORBIDDEN");
  }
}
`
      : `import { auth } from "@clerk/nextjs/server";

export async function requireAuth() {
  const { userId, orgRole } = await auth();
  if (!userId) {
    throw new Error("UNAUTHORIZED");
  }
  return { userId, role: orgRole ?? "user" };
}

export function requireRole(actor, allowedRoles) {
  if (!actor.role || !allowedRoles.includes(actor.role)) {
    throw new Error("FORBIDDEN");
  }
}
`;

    out.files[resolved.proxyFile] = `import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const isProtectedRoute = createRouteMatcher(["/dashboard(.*)"]);

const handler = clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) {
    await auth.protect();
  }
});

export default handler;
export { handler as ${proxyExport} };

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
`;

    out.files[`${appDir}/(auth)/sign-in/[[...sign-in]]/page.${jsxExt}`] = `import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-zinc-50 px-4 py-12 dark:bg-zinc-950">
      <a href="/" className="text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200">
        &larr; Back to ${config.project.name}
      </a>
      <SignIn />
    </main>
  );
}
`;

    out.files[`${appDir}/(dashboard)/dashboard/page.${jsxExt}`] = `import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

export default async function DashboardPage() {
  const { userId } = await auth();
  if (!userId) {
    redirect("/sign-in");
  }

  return (
    <main className="min-h-screen bg-zinc-50 px-6 py-12 text-zinc-950 dark:bg-zinc-950 dark:text-zinc-50">
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center justify-between border-b border-zinc-200 pb-6 dark:border-zinc-800">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              Authenticated · Clerk
            </span>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">Dashboard</h1>
          </div>
          <a
            href="/"
            className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-800 transition hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            &larr; Home
          </a>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Clerk User ID</p>
            <p className="mt-2 font-mono text-sm font-semibold">{userId}</p>
          </div>
          <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Protection Layer</p>
            <p className="mt-2 text-base font-semibold">Server Auth + ${resolved.proxyFile}</p>
          </div>
        </div>
      </div>
    </main>
  );
}
`;
    return out;
  }

  if (provider === "supabase-auth") {
    out.dependencies["@supabase/supabase-js"] = "^2.49.1";
    out.dependencies["@supabase/ssr"] = "^0.6.1";
    out.envVars.push(
      { key: "NEXT_PUBLIC_SUPABASE_URL", value: "https://your-project.supabase.co" },
      { key: "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", value: "sb_publishable_replace_me" },
    );

    out.files[`${authDir}/supabase-server.${ext}`] = `import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createSupabaseServerClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "",
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // Called from a Server Component where setting cookies is not permitted.
          }
        },
      },
    },
  );
}
`;

    out.files[`${authDir}/guard.${ext}`] = isTs
      ? `import { createSupabaseServerClient } from "./supabase-server";

export interface AuthenticatedActor {
  userId: string;
  email?: string | null;
  role?: string;
}

/**
 * Server-side authentication guard for Route Handlers, Server Actions, and Server Components.
 * Always enforce authorization close to data — never rely solely on proxy.ts or middleware.ts.
 */
export async function requireAuth(): Promise<AuthenticatedActor> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  return {
    userId: user.id,
    email: user.email,
    role: (user.app_metadata?.role as string | undefined) ?? "user",
  };
}

export function requireRole(actor: AuthenticatedActor, allowedRoles: string[]): void {
  if (!actor.role || !allowedRoles.includes(actor.role)) {
    throw new Error("FORBIDDEN");
  }
}
`
      : `import { createSupabaseServerClient } from "./supabase-server";

export async function requireAuth() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  return {
    userId: user.id,
    email: user.email,
    role: user.app_metadata?.role ?? "user",
  };
}

export function requireRole(actor, allowedRoles) {
  if (!actor.role || !allowedRoles.includes(actor.role)) {
    throw new Error("FORBIDDEN");
  }
}
`;

    out.files[`${authDir}/supabase-client.${ext}`] = `import { createBrowserClient } from "@supabase/ssr";

export function createSupabaseBrowserClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "",
  );
}
`;

    out.files[resolved.proxyFile] = `import { createServerClient } from "@supabase/ssr";
import { NextResponse${isTs ? ", type NextRequest" : ""} } from "next/server";

export async function ${proxyExport}(request${isTs ? ": NextRequest" : ""}) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "",
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && request.nextUrl.pathname.startsWith("/dashboard")) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
`;

    out.files[`${appDir}/(dashboard)/dashboard/page.${jsxExt}`] = `import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "${authImport}/supabase-server";

export default async function DashboardPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <main className="min-h-screen bg-zinc-50 px-6 py-12 text-zinc-950 dark:bg-zinc-950 dark:text-zinc-50">
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center justify-between border-b border-zinc-200 pb-6 dark:border-zinc-800">
          <div>
            <span className="inline-flex items-center rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              Authenticated · Supabase Auth
            </span>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">Dashboard</h1>
          </div>
          <a
            href="/"
            className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-800 transition hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            &larr; Home
          </a>
        </div>

        <div className="mt-8 rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Signed-in User</p>
          <p className="mt-2 text-lg font-semibold">{user.email}</p>
        </div>
      </div>
    </main>
  );
}
`;
    return out;
  }

  if (provider === "custom") {
    out.dependencies["jose"] = "^6.0.10";
    out.envVars.push({
      key: "SESSION_SECRET",
      value: "replace-with-at-least-32-characters-secret-key",
      comment: "HMAC signing key for custom JWT session cookies",
    });

    out.files[`${authDir}/session.${ext}`] = isTs
      ? `import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export interface SessionPayload {
  userId: string;
  email: string;
}

const SESSION_COOKIE = "nextbirz_session";

function getSecretKey(): Uint8Array {
  return new TextEncoder().encode(
    process.env.SESSION_SECRET ?? "development-only-secret-change-in-production",
  );
}

export async function createSession(payload: SessionPayload): Promise<void> {
  const token = await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (typeof payload.userId === "string" && typeof payload.email === "string") {
      return { userId: payload.userId, email: payload.email };
    }
    return null;
  } catch {
    return null;
  }
}

export async function clearSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}
`
      : `import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const SESSION_COOKIE = "nextbirz_session";

function getSecretKey() {
  return new TextEncoder().encode(
    process.env.SESSION_SECRET ?? "development-only-secret-change-in-production",
  );
}

export async function createSession(payload) {
  const token = await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function getSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return { userId: payload.userId, email: payload.email };
  } catch {
    return null;
  }
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}
`;

    out.files[`${authDir}/guard.${ext}`] = isTs
      ? `import { getSession } from "./session";

export interface AuthenticatedActor {
  userId: string;
  email: string;
  role?: string;
}

/**
 * Server-side authentication guard for Route Handlers, Server Actions, and Server Components.
 * Always enforce authorization close to data — never rely solely on proxy.ts or middleware.ts.
 */
export async function requireAuth(): Promise<AuthenticatedActor> {
  const session = await getSession();
  if (!session) {
    throw new Error("UNAUTHORIZED");
  }
  return { ...session, role: "user" };
}

export function requireRole(actor: AuthenticatedActor, allowedRoles: string[]): void {
  if (!actor.role || !allowedRoles.includes(actor.role)) {
    throw new Error("FORBIDDEN");
  }
}
`
      : `import { getSession } from "./session";

export async function requireAuth() {
  const session = await getSession();
  if (!session) {
    throw new Error("UNAUTHORIZED");
  }
  return { ...session, role: "user" };
}

export function requireRole(actor, allowedRoles) {
  if (!actor.role || !allowedRoles.includes(actor.role)) {
    throw new Error("FORBIDDEN");
  }
}
`;

    // Rate-limited custom login route scaffold with input validation
    out.files[`${appDir}/api/auth/login/route.${ext}`] = `import { NextResponse${isTs ? ", type NextRequest" : ""} } from "next/server";
import { createSession } from "${authImport}/session";
import { checkRateLimit, getClientIp } from "${authImport}/rate-limit";

export async function POST(request${isTs ? ": NextRequest" : ""}) {
  const limit = checkRateLimit(\`auth:login:\${getClientIp(request)}\`, {
    limit: 10,
    windowMs: 60_000,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please try again later." },
      {
        status: 429,
        headers: {
          "Retry-After": String(limit.retryAfterSeconds),
          "X-RateLimit-Remaining": "0",
        },
      },
    );
  }

  let body${isTs ? ": Record<string, unknown>" : ""};
  try {
    body = (await request.json())${isTs ? " as Record<string, unknown>" : ""};
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!email || !email.includes("@") || password.length < 8) {
    return NextResponse.json(
      { error: "Valid email and password (min 8 characters) are required." },
      { status: 400 },
    );
  }

  // Replace with real password verification against your local database user store.
  await createSession({ userId: crypto.randomUUID(), email });
  return NextResponse.json(
    { authenticated: true, email },
    { headers: { "X-RateLimit-Remaining": String(limit.remaining) } },
  );
}
`;

    out.files[resolved.proxyFile] = `import { NextResponse${isTs ? ", type NextRequest" : ""} } from "next/server";

export function ${proxyExport}(request${isTs ? ": NextRequest" : ""}) {
  const session = request.cookies.get("nextbirz_session");
  if (!session && request.nextUrl.pathname.startsWith("/dashboard")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
`;

    out.files[`${appDir}/(dashboard)/dashboard/page.${jsxExt}`] = `import { redirect } from "next/navigation";
import { getSession } from "${authImport}/session";

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  return (
    <main className="min-h-screen bg-zinc-50 px-6 py-12 text-zinc-950 dark:bg-zinc-950 dark:text-zinc-50">
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center justify-between border-b border-zinc-200 pb-6 dark:border-zinc-800">
          <div>
            <span className="inline-flex items-center rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              Authenticated · Custom JWT Session
            </span>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">Dashboard</h1>
          </div>
          <a
            href="/"
            className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-800 transition hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            &larr; Home
          </a>
        </div>

        <div className="mt-8 rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Signed-in User</p>
          <p className="mt-2 text-lg font-semibold">{session.email}</p>
        </div>
      </div>
    </main>
  );
}
`;
  }

  return out;
}
