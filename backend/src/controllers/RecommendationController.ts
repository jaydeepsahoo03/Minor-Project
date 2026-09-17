import { Request, Response } from 'express';
import { RecommendationService } from '../services/RecommendationService';
import { HealthScoreService } from '../services/HealthScoreService';

export class RecommendationController {
  private recService: RecommendationService;
  private healthScoreService: HealthScoreService;

  constructor() {
    this.recService = new RecommendationService();
    this.healthScoreService = new HealthScoreService();
  }

  getAll = async (_req: Request, res: Response): Promise<void> => {
    try {
      const lowStock = this.recService.getLowStockAlerts();
      const deadStock = this.recService.getDeadStockDetection();
      const reorders = this.recService.getReorderRecommendations();
      const healthScore = this.healthScoreService.calculateHealthScore();

      res.json({
        success: true,
        data: {
          lowStock,
          deadStock,
          reorders,
          healthScore
        }
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

  getLowStock = async (_req: Request, res: Response): Promise<void> => {
    try {
      const alerts = this.recService.getLowStockAlerts();
      res.json({ success: true, count: alerts.length, alerts });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

  getDeadStock = async (_req: Request, res: Response): Promise<void> => {
    try {
      const deadStock = this.recService.getDeadStockDetection();
      res.json({ success: true, count: deadStock.length, deadStock });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

  getReorders = async (_req: Request, res: Response): Promise<void> => {
    try {
      const reorders = this.recService.getReorderRecommendations();
      res.json({ success: true, count: reorders.length, reorders });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

  getHealthScore = async (_req: Request, res: Response): Promise<void> => {
    try {
      const healthScore = this.healthScoreService.calculateHealthScore();
      res.json({ success: true, healthScore });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

  applyDeadStockDiscount = async (req: Request, res: Response): Promise<void> => {
    try {
      const { productIds, discountPercent } = req.body as { productIds: number[]; discountPercent: number };
      const result = this.recService.applyDeadStockDiscount(productIds, Number(discountPercent));
      res.json({
        success: true,
        message: `Successfully applied ${discountPercent}% discount to ${result.updatedCount} dead stock items.`,
        data: result
      });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  };

  getIntelligenceCharts = async (_req: Request, res: Response): Promise<void> => {
    try {
      const charts = this.recService.getIntelligenceChartsData();
      res.json({ success: true, charts });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };
}
