import { Router } from 'express';
import { ForecastController } from '../controllers/ForecastController';
import { authenticateJwt } from '../middleware/authMiddleware';

const router = Router();
const controller = new ForecastController();

router.get('/', authenticateJwt, controller.getForecast);

export default router;
