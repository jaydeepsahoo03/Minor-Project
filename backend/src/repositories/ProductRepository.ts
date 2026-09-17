import { db } from '../db';
import { Product } from '../types';

export class ProductRepository {
  findAll(options: { search?: string; category?: string; status?: string } = {}): Product[] {
    let sql = `
      SELECT p.*,
        (SELECT MAX(s.created_at)
         FROM sale_items si
         JOIN sales s ON si.sale_id = s.id
         WHERE si.product_id = p.id) as last_sold_at
      FROM products p
      WHERE p.is_active = 1
    `;
    const params: any[] = [];

    if (options.search) {
      sql += ` AND (p.name LIKE ? OR p.sku LIKE ? OR p.barcode LIKE ?)`;
      const searchParam = `%${options.search.trim()}%`;
      params.push(searchParam, searchParam, searchParam);
    }

    if (options.category && options.category !== 'All') {
      sql += ` AND p.category = ?`;
      params.push(options.category);
    }

    if (options.status) {
      if (options.status === 'low_stock') {
        sql += ` AND p.stock <= p.reorder_level AND p.stock > 0`;
      } else if (options.status === 'out_of_stock') {
        sql += ` AND p.stock = 0`;
      } else if (options.status === 'in_stock') {
        sql += ` AND p.stock > p.reorder_level`;
      } else if (options.status === 'dead_stock') {
        // No sales in last 30 days (or never sold) and has stock
        sql += ` AND p.stock > 0 AND (
          last_sold_at IS NULL OR 
          julianday('now') - julianday(last_sold_at) > 30
        )`;
      }
    }

    sql += ` ORDER BY p.name ASC`;

    const stmt = db.prepare(sql);
    return stmt.all(...params) as Product[];
  }

  findById(id: number): Product | null {
    const stmt = db.prepare('SELECT * FROM products WHERE id = ? AND is_active = 1');
    const product = stmt.get(id) as Product | undefined;
    return product || null;
  }

  findBySku(sku: string): Product | null {
    const stmt = db.prepare('SELECT * FROM products WHERE sku = ? AND is_active = 1');
    const product = stmt.get(sku) as Product | undefined;
    return product || null;
  }

  findByBarcode(barcode: string): Product | null {
    const stmt = db.prepare('SELECT * FROM products WHERE barcode = ? AND is_active = 1');
    const product = stmt.get(barcode) as Product | undefined;
    return product || null;
  }

  create(data: Omit<Product, 'id' | 'is_active' | 'created_at' | 'updated_at'>): Product {
    const stmt = db.prepare(`
      INSERT INTO products (name, sku, barcode, category, cost_price, selling_price, stock, reorder_level, unit)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      data.name,
      data.sku,
      data.barcode || null,
      data.category,
      data.cost_price,
      data.selling_price,
      data.stock,
      data.reorder_level,
      data.unit || 'Unit'
    );

    return this.findById(Number(result.lastInsertRowid))!;
  }

  update(id: number, data: Partial<Product>): Product | null {
    const existing = this.findById(id);
    if (!existing) return null;

    const fields: string[] = [];
    const params: any[] = [];

    if (data.name !== undefined) { fields.push('name = ?'); params.push(data.name); }
    if (data.sku !== undefined) { fields.push('sku = ?'); params.push(data.sku); }
    if (data.barcode !== undefined) { fields.push('barcode = ?'); params.push(data.barcode); }
    if (data.category !== undefined) { fields.push('category = ?'); params.push(data.category); }
    if (data.cost_price !== undefined) { fields.push('cost_price = ?'); params.push(data.cost_price); }
    if (data.selling_price !== undefined) { fields.push('selling_price = ?'); params.push(data.selling_price); }
    if (data.stock !== undefined) { fields.push('stock = ?'); params.push(data.stock); }
    if (data.reorder_level !== undefined) { fields.push('reorder_level = ?'); params.push(data.reorder_level); }
    if (data.unit !== undefined) { fields.push('unit = ?'); params.push(data.unit); }

    fields.push("updated_at = CURRENT_TIMESTAMP");
    params.push(id);

    const sql = `UPDATE products SET ${fields.join(', ')} WHERE id = ?`;
    db.prepare(sql).run(...params);

    return this.findById(id);
  }

  updateStock(id: number, quantityChange: number, dbInstance = db): number {
    const stmt = dbInstance.prepare(`
      UPDATE products
      SET stock = stock + ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND (stock + ?) >= 0
    `);

    const result = stmt.run(quantityChange, id, quantityChange);
    if (result.changes === 0) {
      throw new Error(`Insufficient stock or invalid product ID: ${id}`);
    }

    const updated = dbInstance.prepare('SELECT stock FROM products WHERE id = ?').get(id) as { stock: number };
    return updated.stock;
  }

  delete(id: number): boolean {
    const stmt = db.prepare('UPDATE products SET is_active = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
  }

  getCategories(): string[] {
    const stmt = db.prepare('SELECT DISTINCT category FROM products WHERE is_active = 1 ORDER BY category ASC');
    const rows = stmt.all() as Array<{ category: string }>;
    return rows.map(r => r.category);
  }

  getLowStockCount(): number {
    const stmt = db.prepare('SELECT COUNT(*) as count FROM products WHERE is_active = 1 AND stock <= reorder_level');
    const row = stmt.get() as { count: number };
    return row.count;
  }
}
