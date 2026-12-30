import { z } from "zod";

export const projectsSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1, "Name is required"),
  createdAt: z.date().optional(),
});

export const createProjectsSchema = projectsSchema.omit({ id: true, createdAt: true });

export type ProjectsDto = z.infer<typeof projectsSchema>;
export type CreateProjectsInput = z.infer<typeof createProjectsSchema>;
