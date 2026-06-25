import type { Request, Response, NextFunction } from 'express';
import { userService } from '../services/user.service';
import { sendResponse } from '../utils/response.util';

type WithId = Request<{ id: string }>;

export const userController = {
  getAll: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await userService.findAll(req.query);
      sendResponse(res, 200, 'Users retrieved', result);
    } catch (error) {
      next(error);
    }
  },

  getOne: async (req: WithId, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = await userService.findById(req.params.id);
      sendResponse(res, 200, 'User retrieved', user);
    } catch (error) {
      next(error);
    }
  },

  create: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = await userService.create(req.body);
      sendResponse(res, 201, 'User created', user);
    } catch (error) {
      next(error);
    }
  },

  update: async (req: WithId, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = await userService.update(req.params.id, req.body);
      sendResponse(res, 200, 'User updated', user);
    } catch (error) {
      next(error);
    }
  },

  delete: async (req: WithId, res: Response, next: NextFunction): Promise<void> => {
    try {
      await userService.delete(req.params.id);
      sendResponse(res, 200, 'User deleted');
    } catch (error) {
      next(error);
    }
  },
};
