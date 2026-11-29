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
          WHEN p.selling_price > 0 THEN 
            ROUND(((p.selling_price - p.cost_price) / p.selling_price) * 100, 1)
          ELSE 0 
        END as margin_percent,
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
        acc.totalCostValue += (r.total_cost_value || 0);
        acc.totalRetailValue += (r.total_retail_value || 0);
        acc.totalUnits += (r.stock || 0);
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

    // Grouping by category
    const catMap: Record<string, { category: string; costValue: number; retailValue: number; profit: number; itemsCount: number; unitsCount: number }> = {};
    rows.forEach(r => {
      if (!catMap[r.category]) {
        catMap[r.category] = { category: r.category, costValue: 0, retailValue: 0, profit: 0, itemsCount: 0, unitsCount: 0 };
      }
      catMap[r.category].costValue += (r.total_cost_value || 0);
      catMap[r.category].retailValue += (r.total_retail_value || 0);
      catMap[r.category].profit += (r.potential_profit || 0);
      catMap[r.category].itemsCount += 1;
      catMap[r.category].unitsCount += (r.stock || 0);
    });

    const categoryBreakdown = Object.values(catMap).map(c => ({
      category: c.category,
      costValue: Math.round(c.costValue * 100) / 100,
      retailValue: Math.round(c.retailValue * 100) / 100,
      profit: Math.round(c.profit * 100) / 100,
      itemsCount: c.itemsCount,
      unitsCount: c.unitsCount,
      marginPercent: c.retailValue > 0 ? Math.round((c.profit / c.retailValue) * 1000) / 10 : 0
    }));

    const totalCostValue = Math.round(summary.totalCostValue * 100) / 100;
    const totalRetailValue = Math.round(summary.totalRetailValue * 100) / 100;
    const potentialProfit = Math.round((totalRetailValue - totalCostValue) * 100) / 100;
    const unrealizedMargin = totalRetailValue > 0 ? Math.round((potentialProfit / totalRetailValue) * 1000) / 10 : 0;

    return {
      summary: {
        ...summary,
        totalCostValue,
        totalRetailValue,
        potentialProfit,
        unrealizedMarginPercent: unrealizedMargin
      },
      categoryBreakdown,
      rows
    };
  }

  getProfitabilityReport(startDate?: string, endDate?: string) {
    let salesItemFilter = 'WHERE 1=1';
    const params: any[] = [];

    if (startDate) {
      salesItemFilter += ' AND s.created_at >= ?';
      params.push(startDate);
    }
    if (endDate) {
      salesItemFilter += ' AND s.created_at <= ?';
      params.push(endDate);
    }

    const sql = `
      SELECT 
        p.id as product_id,
        p.name as product_name,
        p.sku,
        p.category,
        p.cost_price,
        p.selling_price,
        COALESCE(sales_data.units_sold, 0) as units_sold,
        ROUND(COALESCE(sales_data.total_revenue, 0), 2) as total_revenue,
        ROUND(COALESCE(sales_data.total_cogs, 0), 2) as total_cogs,
        ROUND(COALESCE(sales_data.gross_profit, 0), 2) as gross_profit,
        CASE 
          WHEN COALESCE(sales_data.total_revenue, 0) > 0 THEN 
            ROUND((sales_data.gross_profit / sales_data.total_revenue) * 100, 1)
          ELSE 0 
        END as margin_percent
      FROM products p
      LEFT JOIN (
        SELECT 
          si.product_id,
          SUM(si.quantity) as units_sold,
          SUM(si.total_price) as total_revenue,
          SUM(si.quantity * si.unit_cost_price) as total_cogs,
          SUM(si.total_price - (si.quantity * si.unit_cost_price)) as gross_profit
        FROM sale_items si
        JOIN sales s ON si.sale_id = s.id
        ${salesItemFilter}
        GROUP BY si.product_id
      ) sales_data ON p.id = sales_data.product_id
      WHERE p.is_active = 1
      ORDER BY gross_profit DESC, total_revenue DESC
    `;

    const rows = db.prepare(sql).all(...params) as any[];

    const summary = rows.reduce(
      (acc, r) => {
        acc.totalRevenue += (r.total_revenue || 0);
        acc.totalCOGS += (r.total_cogs || 0);
        acc.totalGrossProfit += (r.gross_profit || 0);
        acc.totalUnitsSold += (r.units_sold || 0);
        return acc;
      },
      { totalRevenue: 0, totalCOGS: 0, totalGrossProfit: 0, totalUnitsSold: 0 }
    );

    const overallMargin = summary.totalRevenue > 0 
      ? Math.round((summary.totalGrossProfit / summary.totalRevenue) * 1000) / 10 
      : 0;

    // Category profitability summary
    const catMap: Record<string, { category: string; revenue: number; cogs: number; profit: number; units: number }> = {};
    rows.forEach(r => {
      if (!catMap[r.category]) {
        catMap[r.category] = { category: r.category, revenue: 0, cogs: 0, profit: 0, units: 0 };
      }
      catMap[r.category].revenue += (r.total_revenue || 0);
      catMap[r.category].cogs += (r.total_cogs || 0);
      catMap[r.category].profit += (r.gross_profit || 0);
      catMap[r.category].units += (r.units_sold || 0);
    });

    const categorySummary = Object.values(catMap).map(c => ({
      category: c.category,
      revenue: Math.round(c.revenue * 100) / 100,
      cogs: Math.round(c.cogs * 100) / 100,
      profit: Math.round(c.profit * 100) / 100,
      units: c.units,
      marginPercent: c.revenue > 0 ? Math.round((c.profit / c.revenue) * 1000) / 10 : 0
    })).sort((a, b) => b.profit - a.profit);

    return {
      summary: {
        totalRevenue: Math.round(summary.totalRevenue * 100) / 100,
        totalCOGS: Math.round(summary.totalCOGS * 100) / 100,
        totalGrossProfit: Math.round(summary.totalGrossProfit * 100) / 100,
        totalUnitsSold: summary.totalUnitsSold,
        overallMarginPercent: overallMargin
      },
      categorySummary,
      rows
    };
  }
}
