import { Router } from 'express';
import { DashboardController } from '../controllers/DashboardController';
import { authenticateJwt } from '../middleware/authMiddleware';

const router = Router();
const controller = new DashboardController();

router.get('/stats', authenticateJwt, controller.getStats);

export default router;
