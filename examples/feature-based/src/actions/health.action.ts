"use server";

import { z } from "zod";
import { requireAuth } from "@/lib/auth/guard";

const pingInputSchema = z.object({
  echo: z.string().trim().max(100).optional(),
}).optional();

export async function pingServerAction(input?: { echo?: string }) {
  const actor = await requireAuth();
  const parsed = pingInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error("Invalid input payload");
  }
  return {
    ok: true,
    echo: parsed.data?.echo ?? "pong",
    userId: actor.userId,
    timestamp: new Date().toISOString(),
  };
}
