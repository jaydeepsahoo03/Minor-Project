import { Router } from 'express';
import { InventoryController } from '../controllers/InventoryController';
import { authenticateJwt, requireRole } from '../middleware/authMiddleware';
import { validateBody } from '../middleware/validateMiddleware';
import { StockAdjustmentSchema } from '../schemas';

const router = Router();
const controller = new InventoryController();

// Query transactions
router.get('/transactions', authenticateJwt, controller.getTransactions);

// Manual stock adjustment (Admin and Manager)
router.post(
  '/adjust',
  authenticateJwt,
  requireRole(['admin', 'manager']),
  validateBody(StockAdjustmentSchema),
  controller.adjust
);

export default router;
