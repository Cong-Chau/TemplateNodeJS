import { z } from 'zod';

export const createUserDto = z.object({
  name: z.string().min(2),
  email: z.string().email(),
});

export const updateUserDto = z.object({
  name: z.string().min(2).optional(),
  email: z.string().email().optional(),
});

export type CreateUserDto = z.infer<typeof createUserDto>;
export type UpdateUserDto = z.infer<typeof updateUserDto>;
