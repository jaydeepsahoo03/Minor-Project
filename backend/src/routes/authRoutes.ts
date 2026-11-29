import { Router } from 'express';
import { AuthController } from '../controllers/AuthController';
import { validateBody } from '../middleware/validateMiddleware';
import { LoginSchema } from '../schemas';
import { authenticateJwt } from '../middleware/authMiddleware';

const router = Router();
const controller = new AuthController();

router.post('/login', validateBody(LoginSchema), controller.login);
router.get('/me', authenticateJwt, controller.me);
router.get('/profile', authenticateJwt, controller.me);
router.put('/profile', authenticateJwt, controller.updateProfile);
router.post('/forgot-password', controller.forgotPassword);
router.post('/reset-password', controller.resetPassword);
router.post('/logout', authenticateJwt, controller.logout);

export default router;
