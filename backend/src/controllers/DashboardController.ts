import { Request, Response } from 'express';
import { DashboardService } from '../services/DashboardService';
import { HealthScoreService } from '../services/HealthScoreService';

export class DashboardController {
  private dashboardService: DashboardService;
  private healthScoreService: HealthScoreService;

  constructor() {
    this.dashboardService = new DashboardService();
    this.healthScoreService = new HealthScoreService();
  }

  getStats = async (_req: Request, res: Response): Promise<void> => {
    try {
      const stats = this.dashboardService.getDashboardStats();
      const healthScore = this.healthScoreService.calculateHealthScore();

      res.json({
        success: true,
        stats: {
          ...stats,
          healthScore: {
            overallScore: healthScore.overallScore,
            grade: healthScore.grade
          }
        }
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

  getFastMoving = async (req: Request, res: Response): Promise<void> => {
    try {
      const { limit, category, dateRange } = req.query as { limit?: string; category?: string; dateRange?: string };
      const products = this.dashboardService.getFastMoving({
        limit: limit ? parseInt(limit, 10) : 5,
        category,
        dateRange
      });
      res.json({ success: true, count: products.length, products });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

  getSlowMoving = async (req: Request, res: Response): Promise<void> => {
    try {
      const { limit, category, dateRange } = req.query as { limit?: string; category?: string; dateRange?: string };
      const products = this.dashboardService.getSlowMoving({
        limit: limit ? parseInt(limit, 10) : 5,
        category,
        dateRange
      });
      res.json({ success: true, count: products.length, products });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

  getAnalytics = async (_req: Request, res: Response): Promise<void> => {
    try {
      const analytics = this.dashboardService.getAdvancedVisualizations();
      res.json({ success: true, analytics });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };
}
