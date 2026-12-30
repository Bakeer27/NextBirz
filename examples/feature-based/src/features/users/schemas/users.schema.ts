import { z } from "zod";

export const usersSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1, "Name is required"),
  createdAt: z.date().optional(),
});

export const createUsersSchema = usersSchema.omit({ id: true, createdAt: true });

export type UsersDto = z.infer<typeof usersSchema>;
export type CreateUsersInput = z.infer<typeof createUsersSchema>;
