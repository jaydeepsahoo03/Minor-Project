import { Request, Response } from 'express';
import { ReportService } from '../services/ReportService';

export class ReportController {
  private reportService: ReportService;

  constructor() {
    this.reportService = new ReportService();
  }

  getSales = async (req: Request, res: Response): Promise<void> => {
    try {
      const { startDate, endDate } = req.query as { startDate?: string; endDate?: string };
      const report = this.reportService.getSalesReport(startDate, endDate);
      res.json({ success: true, ...report });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

  getInventory = async (_req: Request, res: Response): Promise<void> => {
    try {
      const report = this.reportService.getInventoryReport();
      res.json({ success: true, ...report });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

  getProfit = async (req: Request, res: Response): Promise<void> => {
    try {
      const { startDate, endDate } = req.query as { startDate?: string; endDate?: string };
      const report = this.reportService.getProfitabilityReport(startDate, endDate);
      res.json({ success: true, ...report });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

  exportCsv = async (req: Request, res: Response): Promise<void> => {
    try {
      const { type, startDate, endDate } = req.query as { type: string; startDate?: string; endDate?: string };

      if (type === 'inventory') {
        const csv = this.reportService.generateInventoryCsv();
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename="inventory_valuation_report.csv"');
        res.send(csv);
        return;
      }

      if (type === 'profit') {
        const csv = this.reportService.generateProfitabilityCsv(startDate, endDate);
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename="profitability_report.csv"');
        res.send(csv);
        return;
      }

      // Default to sales
      const csv = this.reportService.generateSalesCsv(startDate, endDate);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="sales_report.csv"');
      res.send(csv);
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };
}
