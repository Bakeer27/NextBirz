import { eq } from "drizzle-orm";
import { db } from "@/infrastructure/database";
import { users } from "@/infrastructure/database/schema";

/**
 * Drizzle ORM-backed service for Projects.
 * Define your `projects` table in src/infrastructure/database/schema.ts.
 */
export class ProjectsService {
  async list() {
    return db.select().from(users);
  }

  async findById(id: number) {
    const rows = await db.select().from(users).where(eq(users.id, id));
    return rows[0] ?? null;
  }
}

export const projectsService = new ProjectsService();
