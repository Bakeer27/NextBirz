import { auth } from "@clerk/nextjs/server";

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
