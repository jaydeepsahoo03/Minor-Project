import { Router } from 'express';
import { RecommendationController } from '../controllers/RecommendationController';
import { authenticateJwt } from '../middleware/authMiddleware';

const router = Router();
const controller = new RecommendationController();

router.get('/', authenticateJwt, controller.getAll);
router.get('/low-stock', authenticateJwt, controller.getLowStock);
router.get('/dead-stock', authenticateJwt, controller.getDeadStock);
router.get('/reorders', authenticateJwt, controller.getReorders);
router.get('/health-score', authenticateJwt, controller.getHealthScore);
router.get('/intelligence-charts', authenticateJwt, controller.getIntelligenceCharts);
router.post('/apply-dead-stock-discount', authenticateJwt, controller.applyDeadStockDiscount);

export default router;
