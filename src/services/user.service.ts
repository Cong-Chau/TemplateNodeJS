import { prisma } from '../config/prisma';
import { AppError } from '../middlewares/error.middleware';
import { getPaginationParams, getPaginationMeta } from '../utils/pagination.util';
import type { PaginationQuery } from '../utils/pagination.util';
import type { CreateUserDto, UpdateUserDto } from '../dtos/user.dto';

const userSelect = {
  id: true,
  email: true,
  name: true,
  role: true,
  createdAt: true,
} as const;

export const userService = {
  async findAll(query: PaginationQuery) {
    const { page, limit, skip } = getPaginationParams(query);

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        skip,
        take: limit,
        select: userSelect,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count(),
    ]);

    return { users, meta: getPaginationMeta(total, page, limit) };
  },

  async findById(id: string) {
    const user = await prisma.user.findUnique({ where: { id }, select: userSelect });
    if (!user) throw new AppError(404, 'User not found');
    return user;
  },

  async create(data: CreateUserDto) {
    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) throw new AppError(409, 'Email already in use');

    return prisma.user.create({ data: { ...data, password: '' }, select: userSelect });
  },

  async update(id: string, data: UpdateUserDto) {
    await userService.findById(id);
    return prisma.user.update({ where: { id }, data, select: userSelect });
  },

  async delete(id: string) {
    await userService.findById(id);
    await prisma.user.delete({ where: { id } });
  },
};
