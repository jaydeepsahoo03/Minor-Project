import { Router } from 'express';
import { ReportController } from '../controllers/ReportController';
import { authenticateJwt, requireRole } from '../middleware/authMiddleware';

const router = Router();
const controller = new ReportController();

// Reports accessible to Admin and Manager
router.use(authenticateJwt, requireRole(['admin', 'manager']));

router.get('/sales', controller.getSales);
router.get('/inventory', controller.getInventory);
router.get('/profit', controller.getProfit);
router.get('/export-csv', controller.exportCsv);

export default router;
