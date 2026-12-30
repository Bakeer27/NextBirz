import type { Projects } from "../entities/projects";

export interface ProjectsRepository {
  list(): Promise<Projects[]>;
}
