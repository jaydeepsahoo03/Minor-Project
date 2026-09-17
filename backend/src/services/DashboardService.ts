import { db } from '../db';
import { SaleRepository } from '../repositories/SaleRepository';
import { ProductRepository } from '../repositories/ProductRepository';
import { CustomerRepository } from '../repositories/CustomerRepository';
import { DashboardStats } from '../types';

export class DashboardService {
  private saleRepo: SaleRepository;
  private productRepo: ProductRepository;
  private customerRepo: CustomerRepository;

  constructor() {
    this.saleRepo = new SaleRepository();
    this.productRepo = new ProductRepository();
    this.customerRepo = new CustomerRepository();
  }

  getDashboardStats(): DashboardStats {
    const todayStats = this.saleRepo.getTodayStats();
    const lowStockCount = this.productRepo.getLowStockCount();

    const totalProducts = (db.prepare('SELECT COUNT(*) as count FROM products WHERE is_active = 1').get() as { count: number }).count;
    const totalCustomers = (db.prepare('SELECT COUNT(*) as count FROM customers').get() as { count: number }).count;

    const salesTrend = this.saleRepo.getSalesTrend(14); // 14-day trend for rich visualization
    const categorySales = this.saleRepo.getCategorySales();
    const topProducts = this.saleRepo.getTopProducts(5);

    const recentSalesRaw = this.saleRepo.findAll({ limit: 6 });
    const recentSales = recentSalesRaw.map(s => ({
      id: s.id,
      invoiceNumber: s.invoice_number,
      customerName: s.customer_name || 'Walk-in Customer',
      totalAmount: s.total_amount,
      paymentMethod: s.payment_method,
      createdAt: s.created_at
    }));

    return {
      todaySales: todayStats.revenue,
      todayProfit: todayStats.profit,
      todayOrders: todayStats.orders,
      lowStockCount,
      totalProducts,
      totalCustomers,
      salesTrend,
      categorySales,
      topProducts,
      recentSales
    };
  }

  getFastMoving(options: { limit?: number; category?: string; dateRange?: string } = {}) {
    return this.saleRepo.getFastMovingProducts(options);
  }

  getSlowMoving(options: { limit?: number; category?: string; dateRange?: string } = {}) {
    return this.saleRepo.getSlowMovingProducts(options);
  }

  getAdvancedVisualizations() {
    return {
      monthlySalesTrend: this.saleRepo.getMonthlySalesTrend(),
      revenueByCategory: this.saleRepo.getCategorySales(),
      inventoryAging: this.saleRepo.getInventoryAgingAnalysis(),
      stockAvailability: this.saleRepo.getStockAvailabilityStatus(),
      profitContribution: this.saleRepo.getProfitContributionByProduct(8),
      topRevenueProducts: this.saleRepo.getTopRevenueProducts(8),
      inventoryValueDistribution: this.saleRepo.getInventoryValueDistribution(),
      categoryPerformance: this.saleRepo.getCategoryPerformanceComparison(),
      seasonalDemand: this.saleRepo.getSeasonalDemandTrend(),
      productLifecycle: this.saleRepo.getProductLifecycleAnalysis()
    };
  }
}
