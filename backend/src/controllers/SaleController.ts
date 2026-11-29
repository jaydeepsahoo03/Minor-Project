import { Response } from 'express';
import { BillingService } from '../services/BillingService';
import { PdfInvoiceService } from '../services/PdfInvoiceService';
import { AuthenticatedRequest } from '../middleware/authMiddleware';

export class SaleController {
  private billingService: BillingService;
  private pdfService: PdfInvoiceService;

  constructor() {
    this.billingService = new BillingService();
    this.pdfService = new PdfInvoiceService();
  }

  create = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const cashierId = req.user?.id;
      const sale = await this.billingService.createBill({
        ...req.body,
        cashierId
      });

      res.status(201).json({
        success: true,
        message: `Sale completed successfully. Invoice #${sale.invoice_number}`,
        sale
      });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  };

  getAll = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { startDate, endDate, customerId, limit, offset } = req.query as any;

      const sales = this.billingService.getSales({
        startDate,
        endDate,
        customerId: customerId ? parseInt(customerId, 10) : undefined,
        limit: limit ? parseInt(limit, 10) : 50,
        offset: offset ? parseInt(offset, 10) : 0
      });

      res.json({ success: true, count: sales.length, sales });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

  getById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const id = parseInt(req.params.id, 10);
      const sale = await this.billingService.getSaleById(id);
      res.json({ success: true, sale });
    } catch (error: any) {
      res.status(404).json({ success: false, error: error.message });
    }
  };

  downloadInvoicePdf = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const id = parseInt(req.params.id, 10);
      const sale = await this.billingService.getSaleById(id);

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="Invoice_${sale.invoice_number}.pdf"`);

      await this.pdfService.generateInvoicePdf(sale, res);
    } catch (error: any) {
      res.status(404).json({ success: false, error: error.message });
    }
  };

  getByReceiptToken = async (req: any, res: Response): Promise<void> => {
    try {
      const token = req.params.token;
      const sale = await this.billingService.getSaleByReceiptToken(token);
      res.json({ success: true, sale });
    } catch (error: any) {
      res.status(404).json({ success: false, error: error.message });
    }
  };

  downloadPublicInvoicePdf = async (req: any, res: Response): Promise<void> => {
    try {
      const token = req.params.token;
      const sale = await this.billingService.getSaleByReceiptToken(token);

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="Invoice_${sale.invoice_number}.pdf"`);

      await this.pdfService.generateInvoicePdf(sale, res);
    } catch (error: any) {
      res.status(404).json({ success: false, error: error.message });
    }
  };
}
