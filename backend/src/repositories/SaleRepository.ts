import { db } from '../db';
import { Sale, SaleItem } from '../types';

export class SaleRepository {
  createSale(
    saleData: {
      invoiceNumber: string;
      customerId?: number | null;
      subtotal: number;
      taxRate: number;
      taxAmount: number;
      discountRate: number;
      discountAmount: number;
      totalAmount: number;
      paymentMethod: string;
      cashierId?: number | null;
      notes?: string | null;
    },
    items: Array<{
      productId: number;
      quantity: number;
      unitCostPrice: number;
      unitPrice: number;
      totalPrice: number;
    }>,
    dbInstance = db
  ): Sale {
    const insertSaleStmt = dbInstance.prepare(`
      INSERT INTO sales (
        invoice_number, customer_id, subtotal, tax_rate, tax_amount,
        discount_rate, discount_amount, total_amount, payment_method, cashier_id, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const saleResult = insertSaleStmt.run(
      saleData.invoiceNumber,
      saleData.customerId || null,
      saleData.subtotal,
      saleData.taxRate,
      saleData.taxAmount,
      saleData.discountRate,
      saleData.discountAmount,
      saleData.totalAmount,
      saleData.paymentMethod,
      saleData.cashierId || null,
      saleData.notes || null
    );

    const saleId = Number(saleResult.lastInsertRowid);

    const insertItemStmt = dbInstance.prepare(`
      INSERT INTO sale_items (
        sale_id, product_id, quantity, unit_cost_price, unit_price, total_price
      ) VALUES (?, ?, ?, ?, ?, ?)
    `);

    items.forEach((item) => {
      insertItemStmt.run(
        saleId,
        item.productId,
        item.quantity,
        item.unitCostPrice,
        item.unitPrice,
        item.totalPrice
      );
    });

    return this.findById(saleId, dbInstance)!;
  }

  findById(id: number, dbInstance = db): Sale | null {
    const saleStmt = dbInstance.prepare(`
      SELECT 
        s.*,
        c.name as customer_name,
        c.phone as customer_phone,
        u.full_name as cashier_name
      FROM sales s
      LEFT JOIN customers c ON s.customer_id = c.id
      LEFT JOIN users u ON s.cashier_id = u.id
      WHERE s.id = ?
    `);

    const sale = saleStmt.get(id) as Sale | undefined;
    if (!sale) return null;

    const itemsStmt = dbInstance.prepare(`
      SELECT 
        si.*,
        p.name as product_name,
        p.sku as product_sku
      FROM sale_items si
      LEFT JOIN products p ON si.product_id = p.id
      WHERE si.sale_id = ?
    `);

    sale.items = itemsStmt.all(id) as SaleItem[];
    return sale;
  }

  findByInvoiceNumber(invoiceNumber: string, dbInstance = db): Sale | null {
    const row = dbInstance.prepare('SELECT id FROM sales WHERE invoice_number = ?').get(invoiceNumber) as { id: number } | undefined;
    if (!row) return null;
    return this.findById(row.id, dbInstance);
  }

  findAll(options: {
    startDate?: string;
    endDate?: string;
    customerId?: number;
    limit?: number;
    offset?: number;
  } = {}): Sale[] {
    let sql = `
      SELECT 
        s.*,
        c.name as customer_name,
        c.phone as customer_phone,
        u.full_name as cashier_name
      FROM sales s
      LEFT JOIN customers c ON s.customer_id = c.id
      LEFT JOIN users u ON s.cashier_id = u.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (options.startDate) {
      sql += ' AND s.created_at >= ?';
      params.push(options.startDate);
    }

    if (options.endDate) {
      sql += ' AND s.created_at <= ?';
      params.push(options.endDate);
    }

    if (options.customerId) {
      sql += ' AND s.customer_id = ?';
      params.push(options.customerId);
    }

    sql += ' ORDER BY s.created_at DESC, s.id DESC';

    const limit = options.limit || 50;
    const offset = options.offset || 0;
    sql += ' LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const stmt = db.prepare(sql);
    const sales = stmt.all(...params) as Sale[];

    // Hydrate items for each sale
    const itemsStmt = db.prepare(`
      SELECT si.*, p.name as product_name, p.sku as product_sku
      FROM sale_items si
      LEFT JOIN products p ON si.product_id = p.id
      WHERE si.sale_id = ?
    `);

    sales.forEach(sale => {
      sale.items = itemsStmt.all(sale.id) as SaleItem[];
    });

    return sales;
  }

  getTodayStats(): { revenue: number; profit: number; orders: number } {
    const stmt = db.prepare(`
      SELECT 
        COALESCE(SUM(s.total_amount), 0) as revenue,
        COUNT(s.id) as orders,
        COALESCE(SUM(
          (SELECT SUM(si.quantity * (si.unit_price - si.unit_cost_price))
           FROM sale_items si WHERE si.sale_id = s.id)
        ), 0) as profit
      FROM sales s
      WHERE date(s.created_at, 'localtime') = date('now', 'localtime')
    `);

    const result = stmt.get() as { revenue: number; profit: number; orders: number };
    return {
      revenue: Math.round(result.revenue * 100) / 100,
      profit: Math.round(result.profit * 100) / 100,
      orders: result.orders
    };
  }

  getSalesTrend(days = 7): Array<{ date: string; revenue: number; profit: number; orders: number }> {
    const stmt = db.prepare(`
      SELECT 
        date(s.created_at, 'localtime') as sale_date,
        ROUND(COALESCE(SUM(s.total_amount), 0), 2) as revenue,
        COUNT(s.id) as orders,
        ROUND(COALESCE(SUM(
          (SELECT SUM(si.quantity * (si.unit_price - si.unit_cost_price))
           FROM sale_items si WHERE si.sale_id = s.id)
        ), 0), 2) as profit
      FROM sales s
      WHERE s.created_at >= datetime('now', '-' || ? || ' days', 'localtime')
      GROUP BY date(s.created_at, 'localtime')
      ORDER BY sale_date ASC
    `);

    const rows = stmt.all(days) as Array<{ sale_date: string; revenue: number; profit: number; orders: number }>;
    return rows.map(r => ({
      date: r.sale_date,
      revenue: r.revenue,
      profit: r.profit,
      orders: r.orders
    }));
  }

  getCategorySales(): Array<{ category: string; revenue: number; units: number }> {
    const stmt = db.prepare(`
      SELECT 
        p.category,
        ROUND(COALESCE(SUM(si.total_price), 0), 2) as revenue,
        COALESCE(SUM(si.quantity), 0) as units
      FROM sale_items si
      JOIN products p ON si.product_id = p.id
      GROUP BY p.category
      ORDER BY revenue DESC
    `);

    return stmt.all() as Array<{ category: string; revenue: number; units: number }>;
  }

  getTopProducts(limit = 5): Array<{ id: number; name: string; category: string; unitsSold: number; revenue: number }> {
    const stmt = db.prepare(`
      SELECT 
        p.id,
        p.name,
        p.category,
        COALESCE(SUM(si.quantity), 0) as unitsSold,
        ROUND(COALESCE(SUM(si.total_price), 0), 2) as revenue
      FROM sale_items si
      JOIN products p ON si.product_id = p.id
      GROUP BY p.id
      ORDER BY unitsSold DESC, revenue DESC
      LIMIT ?
    `);

    return stmt.all(limit) as Array<{ id: number; name: string; category: string; unitsSold: number; revenue: number }>;
  }

  getNextInvoiceNumber(dbInstance = db): string {
    const today = new Date();
    const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
    const prefix = `INV-${dateStr}-`;

    const stmt = dbInstance.prepare(`
      SELECT invoice_number FROM sales 
      WHERE invoice_number LIKE ? 
      ORDER BY id DESC LIMIT 1
    `);

    const lastSale = stmt.get(`${prefix}%`) as { invoice_number: string } | undefined;
    if (!lastSale) {
      return `${prefix}0001`;
    }

    const lastSeq = parseInt(lastSale.invoice_number.replace(prefix, ''), 10);
    const nextSeq = isNaN(lastSeq) ? 1 : lastSeq + 1;
    return `${prefix}${String(nextSeq).padStart(4, '0')}`;
  }
}
