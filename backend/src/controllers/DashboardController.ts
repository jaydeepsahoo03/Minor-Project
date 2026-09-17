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
}
