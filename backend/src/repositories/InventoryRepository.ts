import { db } from '../db';
import { InventoryTransaction, InventoryTransactionType } from '../types';

export class InventoryRepository {
  logTransaction(
    data: {
      productId: number;
      type: InventoryTransactionType;
      quantityChange: number;
      stockAfter: number;
      referenceId?: string | null;
      reason?: string | null;
      createdBy?: number | null;
    },
    dbInstance = db
  ): InventoryTransaction {
    const stmt = dbInstance.prepare(`
      INSERT INTO inventory_transactions (
        product_id, type, quantity_change, stock_after, reference_id, reason, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      data.productId,
      data.type,
      data.quantityChange,
      data.stockAfter,
      data.referenceId || null,
      data.reason || null,
      data.createdBy || null
    );

    const id = Number(result.lastInsertRowid);
    return this.findById(id, dbInstance)!;
  }

  findById(id: number, dbInstance = db): InventoryTransaction | null {
    const stmt = dbInstance.prepare(`
      SELECT 
        it.*,
        p.name as product_name,
        p.sku as product_sku,
        u.full_name as creator_name
      FROM inventory_transactions it
      LEFT JOIN products p ON it.product_id = p.id
      LEFT JOIN users u ON it.created_by = u.id
      WHERE it.id = ?
    `);

    const row = stmt.get(id) as InventoryTransaction | undefined;
    return row || null;
  }

  getTransactions(options: {
    productId?: number;
    type?: string;
    limit?: number;
    offset?: number;
  } = {}): InventoryTransaction[] {
    let sql = `
      SELECT 
        it.*,
        p.name as product_name,
        p.sku as product_sku,
        u.full_name as creator_name
      FROM inventory_transactions it
      LEFT JOIN products p ON it.product_id = p.id
      LEFT JOIN users u ON it.created_by = u.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (options.productId) {
      sql += ' AND it.product_id = ?';
      params.push(options.productId);
    }

    if (options.type && options.type !== 'ALL') {
      sql += ' AND it.type = ?';
      params.push(options.type);
    }

    sql += ' ORDER BY it.created_at DESC, it.id DESC';

    const limit = options.limit || 100;
    const offset = options.offset || 0;
    sql += ' LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const stmt = db.prepare(sql);
    return stmt.all(...params) as InventoryTransaction[];
  }
}
