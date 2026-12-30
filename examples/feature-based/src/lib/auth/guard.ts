import { headers } from "next/headers";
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
