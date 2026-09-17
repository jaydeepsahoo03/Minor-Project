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

  applyDeadStockDiscount(productIds: number[], discountPercent: number): {
    updatedCount: number;
    oldValuation: number;
    newValuation: number;
    estimatedRecoveryValue: number;
    capitalTiedUp: number;
    discountAmount: number;
    updatedProducts: Array<{
      id: number;
      name: string;
      stock: number;
      costPrice: number;
      oldPrice: number;
      newPrice: number;
    }>;
  } {
    if (!productIds || productIds.length === 0) {
      throw new Error('No products selected for discount.');
    }
    if (discountPercent <= 0 || discountPercent > 90) {
      throw new Error('Discount percentage must be between 1% and 90%.');
    }

    const discountMultiplier = 1 - (discountPercent / 100);
    const updatedProducts: Array<{
      id: number;
      name: string;
      stock: number;
      costPrice: number;
      oldPrice: number;
      newPrice: number;
    }> = [];

    let oldValuation = 0;
    let newValuation = 0;
    let totalCostValuation = 0;

    const discountTx = db.transaction(() => {
      const getProdStmt = db.prepare('SELECT id, name, stock, cost_price, selling_price FROM products WHERE id = ?');
      const updateProdStmt = db.prepare(`
        UPDATE products 
        SET selling_price = ?, updated_at = CURRENT_TIMESTAMP 
        WHERE id = ?
      `);

      for (const id of productIds) {
        const prod = getProdStmt.get(id) as { id: number; name: string; stock: number; cost_price: number; selling_price: number } | undefined;
        if (prod) {
          const oldPrice = prod.selling_price;
          const newPrice = Math.max(1, Math.round(oldPrice * discountMultiplier * 100) / 100);

          updateProdStmt.run(newPrice, id);

          oldValuation += prod.stock * oldPrice;
          newValuation += prod.stock * newPrice;
          totalCostValuation += prod.stock * prod.cost_price;

          updatedProducts.push({
            id: prod.id,
            name: prod.name,
            stock: prod.stock,
            costPrice: prod.cost_price,
            oldPrice,
            newPrice
          });
        }
      }
    });

    discountTx();

    const roundedOld = Math.round(oldValuation * 100) / 100;
    const roundedNew = Math.round(newValuation * 100) / 100;
    const roundedCost = Math.round(totalCostValuation * 100) / 100;
    const discountAmount = Math.round((roundedOld - roundedNew) * 100) / 100;

    return {
      updatedCount: updatedProducts.length,
      oldValuation: roundedOld,
      newValuation: roundedNew,
      estimatedRecoveryValue: roundedNew,
      capitalTiedUp: roundedCost,
      discountAmount,
      updatedProducts
    };
  }

  getIntelligenceChartsData() {
    // 1. Sales Velocity
    // Daily velocity trend (last 30 days)
    const velocityTrendRaw = db.prepare(`
      SELECT 
        date(s.created_at, 'localtime') as sale_date,
        COALESCE(SUM(si.quantity), 0) as units_sold
      FROM sales s
      JOIN sale_items si ON s.id = si.sale_id
      WHERE s.created_at >= datetime('now', '-30 days', 'localtime')
      GROUP BY date(s.created_at, 'localtime')
      ORDER BY sale_date ASC
    `).all() as Array<{ sale_date: string; units_sold: number }>;

    const salesVelocityTrend = velocityTrendRaw.map(v => ({
      date: v.sale_date,
      units: v.units_sold,
      velocity: Math.round(v.units_sold * 10) / 10
    }));

    // Fastest-selling products by 30-day velocity
    const fastestProductsRaw = db.prepare(`
      SELECT 
        p.name,
        p.category,
        COALESCE(SUM(si.quantity), 0) as units_sold,
        ROUND(COALESCE(SUM(si.quantity) / 30.0, 0), 2) as daily_velocity
      FROM products p
      JOIN sale_items si ON p.id = si.product_id
      JOIN sales s ON si.sale_id = s.id
      WHERE s.created_at >= datetime('now', '-30 days', 'localtime')
      GROUP BY p.id
      ORDER BY units_sold DESC
      LIMIT 8
    `).all() as Array<{ name: string; category: string; units_sold: number; daily_velocity: number }>;

    // Category velocity comparison
    const categoryVelocityRaw = db.prepare(`
      SELECT 
        p.category,
        COALESCE(SUM(si.quantity), 0) as units_sold,
        ROUND(COALESCE(SUM(si.quantity) / 30.0, 0), 2) as daily_velocity
      FROM products p
      JOIN sale_items si ON p.id = si.product_id
      JOIN sales s ON si.sale_id = s.id
      WHERE s.created_at >= datetime('now', '-30 days', 'localtime')
      GROUP BY p.category
      ORDER BY daily_velocity DESC
    `).all() as Array<{ category: string; units_sold: number; daily_velocity: number }>;

    // 2. Inventory Turns
    // Category turns: Annualized COGS / Category Cost Value
    const categoryTurnsRaw = db.prepare(`
      SELECT 
        p.category,
        ROUND(COALESCE(SUM(p.stock * p.cost_price), 0), 2) as current_inventory_cost,
        ROUND(COALESCE(sales_cogs.annual_cogs, 0), 2) as cogs
      FROM products p
      LEFT JOIN (
        SELECT 
          p2.category,
          SUM(si.quantity * si.unit_cost_price) * 12 as annual_cogs
        FROM sale_items si
        JOIN products p2 ON si.product_id = p2.id
        JOIN sales s ON si.sale_id = s.id
        WHERE s.created_at >= datetime('now', '-30 days', 'localtime')
        GROUP BY p2.category
      ) sales_cogs ON p.category = sales_cogs.category
      WHERE p.is_active = 1
      GROUP BY p.category
    `).all() as Array<{ category: string; current_inventory_cost: number; cogs: number }>;

    const categoryTurns = categoryTurnsRaw.map(c => {
      const turns = c.current_inventory_cost > 0
        ? Math.round((c.cogs / c.current_inventory_cost) * 10) / 10
        : 0;
      return {
        category: c.category,
        turnoverRatio: Math.min(25, turns),
        annualCOGS: c.cogs,
        currentInventoryCost: c.current_inventory_cost
      };
    }).sort((a, b) => b.turnoverRatio - a.turnoverRatio);

    // Product-wise turnover
    const productTurnsRaw = db.prepare(`
      SELECT 
        p.name,
        p.category,
        p.stock,
        p.cost_price,
        ROUND(COALESCE(SUM(si.quantity * si.unit_cost_price) * 12, 0) / (CASE WHEN (p.stock * p.cost_price) > 0 THEN (p.stock * p.cost_price) ELSE 1 END), 1) as turnover_ratio
      FROM products p
      LEFT JOIN sale_items si ON p.id = si.product_id
      LEFT JOIN sales s ON si.sale_id = s.id AND s.created_at >= datetime('now', '-30 days', 'localtime')
      WHERE p.is_active = 1 AND p.stock > 0
      GROUP BY p.id
      ORDER BY turnover_ratio DESC
      LIMIT 8
    `).all() as Array<{ name: string; category: string; stock: number; cost_price: number; turnover_ratio: number }>;

    // Overall store turnover
    const totalCogs30d = (db.prepare(`
      SELECT COALESCE(SUM(si.quantity * si.unit_cost_price), 0) as cogs
      FROM sale_items si
      JOIN sales s ON si.sale_id = s.id
      WHERE s.created_at >= datetime('now', '-30 days', 'localtime')
    `).get() as any).cogs;

    const totalInvCost = (db.prepare(`
      SELECT COALESCE(SUM(stock * cost_price), 0) as inv_cost
      FROM products WHERE is_active = 1
    `).get() as any).inv_cost;

    const overallTurnoverRatio = totalInvCost > 0
      ? Math.round(((totalCogs30d * 12) / totalInvCost) * 10) / 10
      : 0;

    // 3. Gross Margins
    // By Product
    const productMarginsRaw = db.prepare(`
      SELECT 
        p.name,
        p.category,
        ROUND(COALESCE(SUM(si.total_price), 0), 2) as revenue,
        ROUND(COALESCE(SUM(si.total_price - (si.quantity * si.unit_cost_price)), 0), 2) as gross_profit,
        CASE 
          WHEN SUM(si.total_price) > 0 THEN 
            ROUND((SUM(si.total_price - (si.quantity * si.unit_cost_price)) / SUM(si.total_price)) * 100, 1)
          ELSE 
            ROUND(((p.selling_price - p.cost_price) / p.selling_price) * 100, 1)
        END as margin_percent
      FROM products p
      LEFT JOIN sale_items si ON p.id = si.product_id
      WHERE p.is_active = 1
      GROUP BY p.id
      ORDER BY margin_percent DESC
      LIMIT 8
    `).all() as Array<{ name: string; category: string; revenue: number; gross_profit: number; margin_percent: number }>;

    // By Category
    const categoryMarginsRaw = db.prepare(`
      SELECT 
        p.category,
        ROUND(COALESCE(SUM(si.total_price), 0), 2) as revenue,
        ROUND(COALESCE(SUM(si.total_price - (si.quantity * si.unit_cost_price)), 0), 2) as gross_profit,
        CASE 
          WHEN SUM(si.total_price) > 0 THEN 
            ROUND((SUM(si.total_price - (si.quantity * si.unit_cost_price)) / SUM(si.total_price)) * 100, 1)
          ELSE 0 
        END as margin_percent
      FROM products p
      JOIN sale_items si ON p.id = si.product_id
      WHERE p.is_active = 1
      GROUP BY p.category
      ORDER BY margin_percent DESC
    `).all() as Array<{ category: string; revenue: number; gross_profit: number; margin_percent: number }>;

    // Margin Trend over time (Last 14 days)
    const marginTrendRaw = db.prepare(`
      SELECT 
        date(s.created_at, 'localtime') as sale_date,
        ROUND(COALESCE(SUM(s.total_amount), 0), 2) as revenue,
        ROUND(COALESCE(SUM(
          (SELECT SUM(si.quantity * (si.unit_price - si.unit_cost_price))
           FROM sale_items si WHERE si.sale_id = s.id)
        ), 0), 2) as profit
      FROM sales s
      WHERE s.created_at >= datetime('now', '-14 days', 'localtime')
      GROUP BY date(s.created_at, 'localtime')
      ORDER BY sale_date ASC
    `).all() as Array<{ sale_date: string; revenue: number; profit: number }>;

    const marginTrend = marginTrendRaw.map(m => ({
      date: m.sale_date,
      marginPercent: m.revenue > 0 ? Math.round((m.profit / m.revenue) * 1000) / 10 : 0,
      revenue: m.revenue,
      profit: m.profit
    }));

    // 4. Availability
    const stockStats = db.prepare(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN stock > reorder_level THEN 1 ELSE 0 END) as healthy,
        SUM(CASE WHEN stock <= reorder_level AND stock > 0 THEN 1 ELSE 0 END) as low,
        SUM(CASE WHEN stock = 0 THEN 1 ELSE 0 END) as out_of_stock
      FROM products WHERE is_active = 1
    `).get() as { total: number; healthy: number; low: number; out_of_stock: number };

    const totalProds = stockStats.total || 1;
    const availabilityPercentage = Math.round(((stockStats.healthy || 0) / totalProds) * 1000) / 10;

    // Out-of-stock products
    const outOfStockItems = db.prepare(`
      SELECT 
        p.name,
        p.category,
        p.reorder_level as reorderLevel,
        p.selling_price as sellingPrice,
        ROUND(p.reorder_level * p.selling_price, 2) as estimatedLostRevenue
      FROM products p
      WHERE p.is_active = 1 AND p.stock = 0
    `).all() as any[];

    // Low stock items visualization
    const lowStockItems = db.prepare(`
      SELECT 
        p.name,
        p.category,
        p.stock,
        p.reorder_level as reorderLevel,
        (p.reorder_level - p.stock) as deficit
      FROM products p
      WHERE p.is_active = 1 AND p.stock <= p.reorder_level AND p.stock > 0
      ORDER BY p.stock ASC
      LIMIT 8
    `).all() as any[];

    return {
      salesVelocity: {
        trend: salesVelocityTrend,
        fastestProducts: fastestProductsRaw,
        categoryVelocity: categoryVelocityRaw
      },
      inventoryTurns: {
        overallTurnoverRatio,
        categoryTurns,
        productTurns: productTurnsRaw
      },
      grossMargins: {
        byProduct: productMarginsRaw,
        byCategory: categoryMarginsRaw,
        trend: marginTrend
      },
      availability: {
        availabilityPercentage,
        healthyCount: stockStats.healthy || 0,
        lowCount: stockStats.low || 0,
        outOfStockCount: stockStats.out_of_stock || 0,
        outOfStockItems,
        lowStockItems
      }
    };
  }
}
