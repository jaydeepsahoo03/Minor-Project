import { db } from '../db';
import { ForecastService } from './ForecastService';
import { DeadStockItem, ReorderRecommendation } from '../types';

export class RecommendationService {
  private forecastService: ForecastService;

  constructor() {
    this.forecastService = new ForecastService();
  }

  getLowStockAlerts() {
    const sql = `
      SELECT 
        p.id as productId,
        p.name as productName,
        p.sku,
        p.category,
        p.stock as currentStock,
        p.reorder_level as reorderLevel,
        p.cost_price as costPrice,
        p.selling_price as sellingPrice,
        (p.reorder_level - p.stock) as deficit
      FROM products p
      WHERE p.is_active = 1 AND p.stock <= p.reorder_level
      ORDER BY p.stock ASC, deficit DESC
    `;

    return db.prepare(sql).all() as any[];
  }

  getDeadStockDetection(): DeadStockItem[] {
    // Products with 0 sales in the last 30 days and have stock > 0
    const sql = `
      SELECT 
        p.id as productId,
        p.name as productName,
        p.sku,
        p.category,
        p.stock,
        p.cost_price as costPrice,
        p.selling_price as sellingPrice,
        ROUND(p.stock * p.cost_price, 2) as capitalTiedUp,
        COALESCE(
          CAST(ROUND(julianday('now', 'localtime') - julianday(MAX(s.created_at))) AS INTEGER),
          CAST(ROUND(julianday('now', 'localtime') - julianday(p.created_at)) AS INTEGER)
        ) as daysSinceLastSale
      FROM products p
      LEFT JOIN sale_items si ON p.id = si.product_id
      LEFT JOIN sales s ON si.sale_id = s.id
      WHERE p.is_active = 1 AND p.stock > 0
      GROUP BY p.id
      HAVING (
        MAX(s.created_at) IS NULL 
        OR julianday('now', 'localtime') - julianday(MAX(s.created_at)) > 30
      )
      ORDER BY capitalTiedUp DESC
    `;

    const rows = db.prepare(sql).all() as Array<{
      productId: number;
      productName: string;
      sku: string;
      category: string;
      stock: number;
      costPrice: number;
      sellingPrice: number;
      capitalTiedUp: number;
      daysSinceLastSale: number;
    }>;

    return rows.map(r => {
      // Recommend 15% discount for 30-45 days dead stock, 25% for 45-60 days, 40% for >60 days
      let recommendedDiscountPercent = 15;
      if (r.daysSinceLastSale >= 60) {
        recommendedDiscountPercent = 40;
      } else if (r.daysSinceLastSale >= 45) {
        recommendedDiscountPercent = 25;
      }

      return {
        ...r,
        recommendedDiscountPercent
      };
    });
  }

  getReorderRecommendations(): ReorderRecommendation[] {
    const forecasts = this.forecastService.getDemandForecast();

    // Rule: Forecast Demand > Current Stock OR Current Stock <= Reorder Level
    const recommendations: ReorderRecommendation[] = [];

    for (const f of forecasts) {
      const needsReorder = f.forecast7dDemand > f.currentStock || f.currentStock <= f.reorderLevel;

      if (needsReorder) {
        // Target stock = 14 days of inventory + safety buffer (reorder level)
        const targetStock = Math.max(f.reorderLevel * 2, Math.ceil(f.dailyVelocity * 14));
        const suggestedReorderQuantity = Math.max(f.reorderLevel, targetStock - f.currentStock);

        const urgency: 'HIGH' | 'MEDIUM' = (f.currentStock <= f.reorderLevel || f.daysToStockout <= 4)
          ? 'HIGH'
          : 'MEDIUM';

        // Get product cost price
        const prod = db.prepare('SELECT cost_price FROM products WHERE id = ?').get(f.productId) as { cost_price: number };
        const costPrice = prod ? prod.cost_price : 0;
        const estimatedCost = Math.round(suggestedReorderQuantity * costPrice * 100) / 100;

        recommendations.push({
          productId: f.productId,
          productName: f.productName,
          sku: f.sku,
          category: f.category,
          currentStock: f.currentStock,
          reorderLevel: f.reorderLevel,
          dailyVelocity: f.dailyVelocity,
          forecast7dDemand: f.forecast7dDemand,
          suggestedReorderQuantity,
          urgency,
          estimatedCost
        });
      }
    }

    return recommendations.sort((a, b) => (a.urgency === 'HIGH' ? -1 : 1));
  }
}
