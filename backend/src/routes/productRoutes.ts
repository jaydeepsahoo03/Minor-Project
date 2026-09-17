import { Router } from 'express';
import { ProductController } from '../controllers/ProductController';
import { authenticateJwt, requireRole } from '../middleware/authMiddleware';
import { validateBody } from '../middleware/validateMiddleware';
import { CreateProductSchema, UpdateProductSchema } from '../schemas';

const router = Router();
const controller = new ProductController();

// Product read endpoints accessible by all authenticated roles (Cashier, Manager, Admin)
router.get('/', authenticateJwt, controller.getAll);
router.get('/categories', authenticateJwt, controller.getCategories);
router.get('/:id', authenticateJwt, controller.getById);

// Product mutations restricted to Admin and Manager
router.post(
  '/',
  authenticateJwt,
  requireRole(['admin', 'manager']),
  validateBody(CreateProductSchema),
  controller.create
);

router.put(
  '/:id',
  authenticateJwt,
  requireRole(['admin', 'manager']),
  validateBody(UpdateProductSchema),
  controller.update
);

router.delete(
  '/:id',
  authenticateJwt,
  requireRole(['admin']),
  controller.delete
);

export default router;
