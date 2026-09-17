import { Router } from 'express';
import { SaleController } from '../controllers/SaleController';
import { authenticateJwt } from '../middleware/authMiddleware';
import { validateBody } from '../middleware/validateMiddleware';
import { CreateSaleSchema } from '../schemas';

const router = Router();
const controller = new SaleController();

// Cashiers, Managers, and Admins can create bills, list sales, and download invoices
router.post('/', authenticateJwt, validateBody(CreateSaleSchema), controller.create);
router.get('/', authenticateJwt, controller.getAll);
router.get('/:id', authenticateJwt, controller.getById);
router.get('/:id/invoice-pdf', authenticateJwt, controller.downloadInvoicePdf);

export default router;
