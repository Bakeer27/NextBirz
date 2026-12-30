import { z } from "zod";
import { createTRPCRouter, publicProcedure } from "../init";

export const appRouter = createTRPCRouter({
  health: publicProcedure
    .input(z.object({ echo: z.string().optional() }).optional())
    .query(({ input }) => ({
      status: "ok",
      echo: input?.echo ?? "pong",
    })),
});

export type AppRouter = typeof appRouter;
