import { Router } from 'express';
import { userController } from '../controllers/user.controller';
import { validate } from '../middlewares/validate.middleware';
import { createUserDto, updateUserDto } from '../dtos/user.dto';

const router = Router();

router.get('/', userController.getAll);
router.get('/:id', userController.getOne);
router.post('/', validate(createUserDto), userController.create);
router.patch('/:id', validate(updateUserDto), userController.update);
router.delete('/:id', userController.delete);

export default router;
