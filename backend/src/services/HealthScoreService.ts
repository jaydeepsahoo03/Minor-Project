import { db } from '../db';
import { RetailHealthScoreResult, HealthScoreComponent } from '../types';

export class HealthScoreService {
  calculateHealthScore(): RetailHealthScoreResult {
    // 1. Stock Availability (Max 20 points)
    // Measures percentage of products with healthy stock (stock > reorder_level)
    const stockStats = db.prepare(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN stock > reorder_level THEN 1 ELSE 0 END) as healthy,
        SUM(CASE WHEN stock <= reorder_level AND stock > 0 THEN 1 ELSE 0 END) as low,
        SUM(CASE WHEN stock = 0 THEN 1 ELSE 0 END) as out_of_stock
      FROM products WHERE is_active = 1
    `).get() as { total: number; healthy: number; low: number; out_of_stock: number };

    const totalProducts = stockStats.total || 1;
    const healthyRatio = (stockStats.healthy || 0) / totalProducts;
    const stockScore = Math.round(healthyRatio * 20);

    const stockComponent: HealthScoreComponent = {
      score: stockScore,
      maxScore: 20,
      percentage: Math.round(healthyRatio * 100),
      status: stockScore >= 16 ? 'EXCELLENT' : stockScore >= 12 ? 'GOOD' : stockScore >= 8 ? 'FAIR' : 'POOR',
      feedback: `${stockStats.healthy} of ${totalProducts} products have healthy stock levels. ${stockStats.low || 0} are low stock, ${stockStats.out_of_stock || 0} out of stock.`
    };

    // 2. Inventory Health (Max 25 points)
    // Measures capital efficiency: penalizes dead stock (products with 0 sales in 30 days)
    const deadStockCount = (db.prepare(`
      SELECT COUNT(DISTINCT p.id) as count
      FROM products p
      LEFT JOIN sale_items si ON p.id = si.product_id
      LEFT JOIN sales s ON si.sale_id = s.id
      WHERE p.is_active = 1 AND p.stock > 0
      GROUP BY p.id
      HAVING (MAX(s.created_at) IS NULL OR julianday('now', 'localtime') - julianday(MAX(s.created_at)) > 30)
    `).all() as any[]).length;

    const deadStockRatio = deadStockCount / totalProducts;
    const activeInventoryRatio = Math.max(0, 1 - deadStockRatio);
    const inventoryScore = Math.round(activeInventoryRatio * 25);

    const inventoryComponent: HealthScoreComponent = {
      score: inventoryScore,
      maxScore: 25,
      percentage: Math.round(activeInventoryRatio * 100),
      status: inventoryScore >= 21 ? 'EXCELLENT' : inventoryScore >= 17 ? 'GOOD' : inventoryScore >= 12 ? 'FAIR' : 'POOR',
      feedback: deadStockCount === 0 
        ? 'Zero dead stock detected. Excellent inventory turnover!'
        : `${deadStockCount} items have zero sales in the last 30 days. Liquidate to unlock cash flow.`
    };

    // 3. Profitability (Max 25 points)
    // Measures gross profit margin percentage across all historical sales
    const marginStats = db.prepare(`
      SELECT 
        COALESCE(SUM(si.total_price), 0) as totalRevenue,
        COALESCE(SUM(si.quantity * si.unit_cost_price), 0) as totalCogs
      FROM sale_items si
    `).get() as { totalRevenue: number; totalCogs: number };

    const totalRev = marginStats.totalRevenue || 0;
    const grossProfit = totalRev - (marginStats.totalCogs || 0);
    const grossMarginPercent = totalRev > 0 ? (grossProfit / totalRev) * 100 : 0;

    // Benchmark: 35%+ is full 25 points, scaled down to 10%
    const profitRatio = Math.min(1, Math.max(0, grossMarginPercent / 35));
    const profitScore = Math.round(profitRatio * 25);

    const profitComponent: HealthScoreComponent = {
      score: profitScore,
      maxScore: 25,
      percentage: Math.round(grossMarginPercent * 10) / 10,
      status: profitScore >= 20 ? 'EXCELLENT' : profitScore >= 15 ? 'GOOD' : profitScore >= 10 ? 'FAIR' : 'POOR',
      feedback: `Overall gross profit margin is ${Math.round(grossMarginPercent)}%. Target benchmark is 35%+ for retail.`
    };

    // 4. Sales Performance (Max 30 points)
    // Measures consistency and volume of orders in past 7 days vs baseline
    const salesVolumeStats = db.prepare(`
      SELECT 
        COUNT(id) as ordersLast7d,
        COALESCE(SUM(total_amount), 0) as revenueLast7d
      FROM sales
      WHERE created_at >= datetime('now', '-7 days', 'localtime')
    `).get() as { ordersLast7d: number; revenueLast7d: number };

    // Expect at least 14 orders a week for full 30 points (2/day)
    const salesVolumeRatio = Math.min(1, (salesVolumeStats.ordersLast7d || 0) / 14);
    const salesScore = Math.round(salesVolumeRatio * 30);

    const salesComponent: HealthScoreComponent = {
      score: salesScore,
      maxScore: 30,
      percentage: Math.round(salesVolumeRatio * 100),
      status: salesScore >= 25 ? 'EXCELLENT' : salesScore >= 18 ? 'GOOD' : salesScore >= 12 ? 'FAIR' : 'POOR',
      feedback: `Generated ${salesVolumeStats.ordersLast7d} orders (₹${Math.round(salesVolumeStats.revenueLast7d).toLocaleString()}) in the last 7 days.`
    };

    // Total Overall Score
    const overallScore = stockScore + inventoryScore + profitScore + salesScore;

    let grade: 'A+' | 'A' | 'B' | 'C' | 'D' = 'C';
    if (overallScore >= 90) grade = 'A+';
    else if (overallScore >= 80) grade = 'A';
    else if (overallScore >= 70) grade = 'B';
    else if (overallScore >= 55) grade = 'C';
    else grade = 'D';

    const recommendations: string[] = [];
    if (stockStats.low > 0) {
      recommendations.push(`Restock ${stockStats.low} items currently at or below reorder threshold.`);
    }
    if (deadStockCount > 0) {
      recommendations.push(`Discount ${deadStockCount} stagnant products to clear dead stock and recover capital.`);
    }
    if (grossMarginPercent < 30) {
      recommendations.push('Review supplier cost prices and adjust markups on high-turnover categories.');
    }
    if (salesVolumeStats.ordersLast7d < 14) {
      recommendations.push('Run weekend bundle promotions to boost checkout frequency and footfall.');
    }
    if (recommendations.length === 0) {
      recommendations.push('All retail health indicators are performing at optimal benchmarks!');
    }

    return {
      overallScore,
      grade,
      summary: `InsightCart Health Score is ${overallScore}/100 (Grade ${grade}). Store operations are running efficiently with targeted areas for stock optimization.`,
      components: {
        salesPerformance: salesComponent,
        inventoryHealth: inventoryComponent,
        profitability: profitComponent,
        stockAvailability: stockComponent
      },
      recommendations
    };
  }
}
