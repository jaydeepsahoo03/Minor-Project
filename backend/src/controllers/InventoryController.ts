import { Response } from 'express';
import { InventoryService } from '../services/InventoryService';
import { AuthenticatedRequest } from '../middleware/authMiddleware';

export class InventoryController {
  private invService: InventoryService;

  constructor() {
    this.invService = new InventoryService();
  }

  adjust = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { productId, type, quantityChange, reason } = req.body;
      const userId = req.user?.id;

      const result = this.invService.adjustStock({
        productId,
        type,
        quantityChange,
        reason,
        userId
      });

      res.json({
        success: true,
        message: 'Stock adjusted successfully',
        ...result
      });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  };

  getTransactions = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const productId = req.query.productId ? parseInt(req.query.productId as string, 10) : undefined;
      const type = req.query.type as string | undefined;
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 50;
      const offset = req.query.offset ? parseInt(req.query.offset as string, 10) : 0;

      const transactions = this.invService.getTransactionHistory({
        productId,
        type,
        limit,
        offset
      });

      res.json({ success: true, count: transactions.length, transactions });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };
}
