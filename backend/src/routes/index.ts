import { Router } from 'express';
import authRoutes from './authRoutes';
import productRoutes from './productRoutes';
import inventoryRoutes from './inventoryRoutes';
import saleRoutes from './saleRoutes';
import dashboardRoutes from './dashboardRoutes';
import forecastRoutes from './forecastRoutes';
import recommendationRoutes from './recommendationRoutes';
import reportRoutes from './reportRoutes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/products', productRoutes);
router.use('/inventory', inventoryRoutes);
router.use('/sales', saleRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/forecast', forecastRoutes);
router.use('/recommendations', recommendationRoutes);
router.use('/reports', reportRoutes);

export default router;
