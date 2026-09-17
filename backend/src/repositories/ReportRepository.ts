import { db } from '../db';

export class ReportRepository {
  getSalesReport(startDate?: string, endDate?: string) {
    let sql = `
      SELECT 
        s.id,
        s.invoice_number,
        s.created_at,
        COALESCE(c.name, 'Walk-in Customer') as customer_name,
        COALESCE(u.full_name, 'System') as cashier_name,
        s.payment_method,
        s.subtotal,
        s.discount_amount,
        s.tax_amount,
        s.total_amount,
        (
          SELECT ROUND(SUM(si.quantity * (si.unit_price - si.unit_cost_price)), 2)
          FROM sale_items si WHERE si.sale_id = s.id
        ) as gross_profit,
        (
          SELECT SUM(si.quantity)
          FROM sale_items si WHERE si.sale_id = s.id
        ) as total_items
      FROM sales s
      LEFT JOIN customers c ON s.customer_id = c.id
      LEFT JOIN users u ON s.cashier_id = u.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (startDate) {
      sql += ' AND s.created_at >= ?';
      params.push(startDate);
    }
    if (endDate) {
      sql += ' AND s.created_at <= ?';
      params.push(endDate);
    }

    sql += ' ORDER BY s.created_at DESC';

    const stmt = db.prepare(sql);
    const rows = stmt.all(...params) as any[];

    // Totals summary
    const summary = rows.reduce(
      (acc, curr) => {
        acc.totalSales += curr.total_amount;
        acc.totalProfit += (curr.gross_profit || 0);
        acc.totalTax += curr.tax_amount;
        acc.totalDiscount += curr.discount_amount;
        acc.ordersCount += 1;
        return acc;
      },
      { totalSales: 0, totalProfit: 0, totalTax: 0, totalDiscount: 0, ordersCount: 0 }
    );

    return {
      summary: {
        totalSales: Math.round(summary.totalSales * 100) / 100,
        totalProfit: Math.round(summary.totalProfit * 100) / 100,
        totalTax: Math.round(summary.totalTax * 100) / 100,
        totalDiscount: Math.round(summary.totalDiscount * 100) / 100,
        ordersCount: summary.ordersCount
      },
      rows
    };
  }

  getInventoryValuationReport() {
    const sql = `
      SELECT 
        p.id,
        p.name,
        p.sku,
        p.category,
        p.stock,
        p.reorder_level,
        p.unit,
        p.cost_price,
        p.selling_price,
        ROUND(p.stock * p.cost_price, 2) as total_cost_value,
        ROUND(p.stock * p.selling_price, 2) as total_retail_value,
        ROUND((p.stock * p.selling_price) - (p.stock * p.cost_price), 2) as potential_profit,
        CASE
          WHEN p.stock = 0 THEN 'OUT_OF_STOCK'
          WHEN p.stock <= p.reorder_level THEN 'LOW_STOCK'
          ELSE 'HEALTHY'
        END as stock_status
      FROM products p
      WHERE p.is_active = 1
      ORDER BY p.category ASC, p.name ASC
    `;

    const rows = db.prepare(sql).all() as any[];

    const summary = rows.reduce(
      (acc, r) => {
        acc.totalCostValue += r.total_cost_value;
        acc.totalRetailValue += r.total_retail_value;
        acc.totalUnits += r.stock;
        if (r.stock_status === 'LOW_STOCK') acc.lowStockItems += 1;
        if (r.stock_status === 'OUT_OF_STOCK') acc.outOfStockItems += 1;
        return acc;
      },
      {
        totalCostValue: 0,
        totalRetailValue: 0,
        totalUnits: 0,
        totalSKUs: rows.length,
        lowStockItems: 0,
        outOfStockItems: 0
      }
    );

    return {
      summary: {
        ...summary,
        totalCostValue: Math.round(summary.totalCostValue * 100) / 100,
        totalRetailValue: Math.round(summary.totalRetailValue * 100) / 100,
        potentialProfit: Math.round((summary.totalRetailValue - summary.totalCostValue) * 100) / 100
      },
      rows
    };
  }

  getProfitabilityReport(startDate?: string, endDate?: string) {
    let sql = `
      SELECT 
        p.id as product_id,
        p.name as product_name,
        p.category,
        p.cost_price,
        p.selling_price,
        COALESCE(SUM(si.quantity), 0) as units_sold,
        ROUND(COALESCE(SUM(si.total_price), 0), 2) as total_revenue,
        ROUND(COALESCE(SUM(si.quantity * si.unit_cost_price), 0), 2) as total_cogs,
        ROUND(COALESCE(SUM(si.total_price - (si.quantity * si.unit_cost_price)), 0), 2) as gross_profit,
        CASE 
          WHEN SUM(si.total_price) > 0 THEN 
            ROUND((SUM(si.total_price - (si.quantity * si.unit_cost_price)) / SUM(si.total_price)) * 100, 1)
          ELSE 0 
        END as margin_percent
      FROM products p
      LEFT JOIN sale_items si ON p.id = si.product_id
      LEFT JOIN sales s ON si.sale_id = s.id
      WHERE p.is_active = 1
    `;
    const params: any[] = [];

    if (startDate) {
      sql += ' AND (s.created_at IS NULL OR s.created_at >= ?)';
      params.push(startDate);
    }
    if (endDate) {
      sql += ' AND (s.created_at IS NULL OR s.created_at <= ?)';
      params.push(endDate);
    }

    sql += ' GROUP BY p.id ORDER BY gross_profit DESC';

    const rows = db.prepare(sql).all(...params) as any[];

    const summary = rows.reduce(
      (acc, r) => {
        acc.totalRevenue += r.total_revenue;
        acc.totalCOGS += r.total_cogs;
        acc.totalGrossProfit += r.gross_profit;
        return acc;
      },
      { totalRevenue: 0, totalCOGS: 0, totalGrossProfit: 0 }
    );

    const overallMargin = summary.totalRevenue > 0 
      ? Math.round((summary.totalGrossProfit / summary.totalRevenue) * 1000) / 10 
      : 0;

    return {
      summary: {
        totalRevenue: Math.round(summary.totalRevenue * 100) / 100,
        totalCOGS: Math.round(summary.totalCOGS * 100) / 100,
        totalGrossProfit: Math.round(summary.totalGrossProfit * 100) / 100,
        overallMarginPercent: overallMargin
      },
      rows
    };
  }
}
