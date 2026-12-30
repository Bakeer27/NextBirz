import { prisma } from "@/lib/db/prisma";

/**
 * Prisma-backed service for Users.
 * Add a `model Users` to prisma/schema.prisma and run `prisma generate`.
 */
export class UsersService {
  async list() {
    // Example Prisma query — replace `user` with `users` once added to schema.prisma
    return prisma.user.findMany({ orderBy: { createdAt: "desc" } });
  }

  async findById(id: string) {
    return prisma.user.findUnique({ where: { id } });
  }
}

export const usersService = new UsersService();
