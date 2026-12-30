"use server";

import { z } from "zod";
import { requireAuth } from "@/lib/auth/guard";

const createUsersInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
});

export async function listUsersAction() {
  await requireAuth();
  return [];
}

export async function createUsersAction(input: unknown) {
  await requireAuth();
  const parsed = createUsersInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error("Validation failed");
  }
  return { id: crypto.randomUUID(), ...parsed.data };
}
