import { Request, Response } from 'express';
import { ForecastService } from '../services/ForecastService';

export class ForecastController {
  private forecastService: ForecastService;

  constructor() {
    this.forecastService = new ForecastService();
  }

  getForecast = async (_req: Request, res: Response): Promise<void> => {
    try {
      const forecasts = this.forecastService.getDemandForecast();
      res.json({
        success: true,
        count: forecasts.length,
        method: '7-Day Moving Average',
        forecasts
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };
}
