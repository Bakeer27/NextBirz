import { z } from "zod";

export const billingSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1, "Name is required"),
  createdAt: z.date().optional(),
});

export const createBillingSchema = billingSchema.omit({ id: true, createdAt: true });

export type BillingDto = z.infer<typeof billingSchema>;
export type CreateBillingInput = z.infer<typeof createBillingSchema>;
