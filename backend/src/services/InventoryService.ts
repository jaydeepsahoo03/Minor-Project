import { db } from '../db';
import { InventoryRepository } from '../repositories/InventoryRepository';
import { ProductRepository } from '../repositories/ProductRepository';
import { InventoryTransaction, InventoryTransactionType } from '../types';

export class InventoryService {
  private invRepo: InventoryRepository;
  private productRepo: ProductRepository;

  constructor() {
    this.invRepo = new InventoryRepository();
    this.productRepo = new ProductRepository();
  }

  adjustStock(data: {
    productId: number;
    type: InventoryTransactionType;
    quantityChange: number;
    reason: string;
    userId?: number;
  }): { product: any; transaction: InventoryTransaction } {
    const product = this.productRepo.findById(data.productId);
    if (!product) {
      throw new Error(`Product with ID ${data.productId} not found`);
    }

    // Determine directional change:
    // If RESTOCK or RETURN: quantity must be positive addition
    // If DAMAGE: quantity reduction
    // If ADJUSTMENT: can be positive or negative
    let netChange = data.quantityChange;
    if (data.type === 'DAMAGE' && netChange > 0) {
      netChange = -netChange;
    }

    if (product.stock + netChange < 0) {
      throw new Error(`Stock adjustment would result in negative stock. Current stock is ${product.stock}, change is ${netChange}.`);
    }

    // Run transaction
    const adjustTx = db.transaction(() => {
      const newStock = this.productRepo.updateStock(data.productId, netChange);
      const tx = this.invRepo.logTransaction({
        productId: data.productId,
        type: data.type,
        quantityChange: netChange,
        stockAfter: newStock,
        reason: data.reason,
        createdBy: data.userId
      });

      const updatedProduct = this.productRepo.findById(data.productId);
      return { product: updatedProduct, transaction: tx };
    });

    return adjustTx();
  }

  getTransactionHistory(options: {
    productId?: number;
    type?: string;
    limit?: number;
    offset?: number;
  }): InventoryTransaction[] {
    return this.invRepo.getTransactions(options);
  }
}
