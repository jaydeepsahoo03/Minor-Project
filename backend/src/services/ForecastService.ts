import { db } from '../db';
import { ForecastItem } from '../types';

export class ForecastService {
  getDemandForecast(): ForecastItem[] {
    // 7-Day Moving Average algorithm
    // Query total units sold per product in the last 7 days
    const sql = `
      SELECT 
        p.id as product_id,
        p.name as product_name,
        p.sku,
        p.category,
        p.stock as current_stock,
        p.reorder_level,
        COALESCE(
          (
            SELECT SUM(si.quantity)
            FROM sale_items si
            JOIN sales s ON si.sale_id = s.id
            WHERE si.product_id = p.id
              AND s.created_at >= datetime('now', '-7 days', 'localtime')
          ), 0
        ) as sales_last_7_days
      FROM products p
      WHERE p.is_active = 1
      ORDER BY sales_last_7_days DESC, p.stock ASC
    `;

    const rows = db.prepare(sql).all() as Array<{
      product_id: number;
      product_name: string;
      sku: string;
      category: string;
      current_stock: number;
      reorder_level: number;
      sales_last_7_days: number;
    }>;

    return rows.map(r => {
      // Daily sales velocity = sales in last 7 days / 7
      const dailyVelocity = Math.round((r.sales_last_7_days / 7) * 100) / 100;
      const forecast7dDemand = Math.round(dailyVelocity * 7);
      const forecast14dDemand = Math.round(dailyVelocity * 14);
      const forecast30dDemand = Math.round(dailyVelocity * 30);

      let daysToStockout = dailyVelocity > 0 
        ? Math.round((r.current_stock / dailyVelocity) * 10) / 10 
        : 999;

      let stockoutRisk: ForecastItem['stockoutRisk'] = 'ADEQUATE';
      if (r.current_stock === 0) {
        stockoutRisk = 'CRITICAL';
      } else if (daysToStockout <= 3) {
        stockoutRisk = 'CRITICAL';
      } else if (daysToStockout <= 7) {
        stockoutRisk = 'HIGH';
      } else if (daysToStockout <= 14) {
        stockoutRisk = 'MODERATE';
      } else if (daysToStockout <= 30) {
        stockoutRisk = 'LOW';
      }

      return {
        productId: r.product_id,
        productName: r.product_name,
        sku: r.sku,
        category: r.category,
        currentStock: r.current_stock,
        reorderLevel: r.reorder_level,
        salesLast7Days: r.sales_last_7_days,
        dailyVelocity,
        forecast7dDemand,
        forecast14dDemand,
        forecast30dDemand,
        daysToStockout: daysToStockout === 999 ? -1 : daysToStockout,
        stockoutRisk
      };
    });
  }
}
