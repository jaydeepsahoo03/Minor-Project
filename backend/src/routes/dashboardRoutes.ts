import { Router } from 'express';
import { DashboardController } from '../controllers/DashboardController';
import { authenticateJwt } from '../middleware/authMiddleware';

const router = Router();
const controller = new DashboardController();

router.get('/stats', authenticateJwt, controller.getStats);
router.get('/fast-moving', authenticateJwt, controller.getFastMoving);
router.get('/slow-moving', authenticateJwt, controller.getSlowMoving);
router.get('/analytics', authenticateJwt, controller.getAnalytics);

export default router;
