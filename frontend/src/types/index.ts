export type UserRole = 'admin' | 'manager' | 'cashier';

export interface User {
  id: number;
  username: string;
  fullName: string;
  role: UserRole;
  email?: string | null;
  phone?: string | null;
  profilePicture?: string | null;
  createdAt?: string;
}

export interface Product {
  id: number;
  name: string;
  sku: string;
  barcode?: string | null;
  category: string;
  cost_price: number;
  selling_price: number;
  stock: number;
  reorder_level: number;
  unit: string;
  is_active: number;
  created_at: string;
  updated_at: string;
  last_sold_at?: string | null;
}

export interface Customer {
  id: number;
  name: string;
  phone?: string | null;
  email?: string | null;
  created_at: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface SaleItem {
  id: number;
  sale_id: number;
  product_id: number;
  product_name?: string;
  product_sku?: string;
  quantity: number;
  unit_cost_price: number;
  unit_price: number;
  total_price: number;
}

export interface Sale {
  id: number;
  invoice_number: string;
  customer_id?: number | null;
  customer_name?: string | null;
  customer_phone?: string | null;
  subtotal: number;
  tax_rate: number;
  tax_amount: number;
  discount_rate: number;
  discount_amount: number;
  total_amount: number;
  payment_method: 'cash' | 'card' | 'upi' | 'other';
  cashier_id?: number | null;
  cashier_name?: string | null;
  receipt_token?: string | null;
  receipt_url?: string | null;
  notes?: string | null;
  created_at: string;
  items?: SaleItem[];
}

export interface InventoryTransaction {
  id: number;
  product_id: number;
  product_name?: string;
  product_sku?: string;
  type: 'SALE' | 'RESTOCK' | 'ADJUSTMENT' | 'DAMAGE' | 'RETURN';
  quantity_change: number;
  stock_after: number;
  reference_id?: string | null;
  reason?: string | null;
  created_by?: number | null;
  creator_name?: string | null;
  created_at: string;
}

export interface DashboardStats {
  todaySales: number;
  todayProfit: number;
  todayOrders: number;
  lowStockCount: number;
  totalProducts: number;
  totalCustomers: number;
  salesTrend: Array<{
    date: string;
    revenue: number;
    profit: number;
    orders: number;
  }>;
  categorySales: Array<{
    category: string;
    revenue: number;
    units: number;
  }>;
  topProducts: Array<{
    id: number;
    name: string;
    category: string;
    unitsSold: number;
    revenue: number;
  }>;
  recentSales: Array<{
    id: number;
    invoiceNumber: string;
    customerName: string;
    totalAmount: number;
    paymentMethod: string;
    createdAt: string;
  }>;
  healthScore?: {
    overallScore: number;
    grade: string;
  };
}

export interface ForecastItem {
  productId: number;
  productName: string;
  sku: string;
  category: string;
  currentStock: number;
  reorderLevel: number;
  salesLast7Days: number;
  dailyVelocity: number;
  forecast7dDemand: number;
  forecast14dDemand: number;
  forecast30dDemand: number;
  daysToStockout: number;
  stockoutRisk: 'CRITICAL' | 'HIGH' | 'MODERATE' | 'LOW' | 'ADEQUATE';
}

export interface DeadStockItem {
  productId: number;
  productName: string;
  sku: string;
  category: string;
  stock: number;
  costPrice: number;
  sellingPrice: number;
  capitalTiedUp: number;
  daysSinceLastSale: number;
  recommendedDiscountPercent: number;
}

export interface ReorderRecommendation {
  productId: number;
  productName: string;
  sku: string;
  category: string;
  currentStock: number;
  reorderLevel: number;
  dailyVelocity: number;
  forecast7dDemand: number;
  suggestedReorderQuantity: number;
  urgency: 'HIGH' | 'MEDIUM';
  estimatedCost: number;
}

export interface HealthScoreComponent {
  score: number;
  maxScore: number;
  percentage: number;
  status: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR';
  feedback: string;
}

export interface RetailHealthScoreResult {
  overallScore: number;
  grade: 'A+' | 'A' | 'B' | 'C' | 'D';
  summary: string;
  components: {
    salesPerformance: HealthScoreComponent;
    inventoryHealth: HealthScoreComponent;
    profitability: HealthScoreComponent;
    stockAvailability: HealthScoreComponent;
  };
  recommendations: string[];
}

export interface FastMovingItem {
  id: number;
  name: string;
  sku: string;
  category: string;
  stock: number;
  unitsSold: number;
  revenue: number;
  profit: number;
}

export interface SlowMovingItem {
  id: number;
  name: string;
  sku: string;
  category: string;
  stock: number;
  costPrice: number;
  sellingPrice: number;
  unitsSold: number;
  revenue: number;
  daysSinceLastSale: number;
  capitalTiedUp: number;
}

export interface DashboardAnalytics {
  monthlySalesTrend: Array<{
    month: string;
    monthLabel: string;
    revenue: number;
    profit: number;
    orders: number;
  }>;
  revenueByCategory: Array<{
    category: string;
    revenue: number;
    units: number;
  }>;
  inventoryAging: Array<{
    bracket: string;
    itemCount: number;
    totalUnits: number;
    capitalTiedUp: number;
    percentage: number;
  }>;
  stockAvailability: {
    healthyCount: number;
    lowStockCount: number;
    outOfStockCount: number;
    totalProducts: number;
    healthyUnits: number;
    lowStockUnits: number;
    data: Array<{ name: string; value: number; color: string }>;
  };
  profitContribution: Array<{
    name: string;
    category: string;
    grossProfit: number;
    revenue: number;
    marginPercent: number;
  }>;
  topRevenueProducts: Array<{
    name: string;
    category: string;
    revenue: number;
    unitsSold: number;
  }>;
  inventoryValueDistribution: Array<{
    category: string;
    costValue: number;
    retailValue: number;
    potentialProfit: number;
  }>;
  categoryPerformance: Array<{
    category: string;
    revenue: number;
    unitsSold: number;
    ordersCount: number;
    avgOrderValue: number;
  }>;
  seasonalDemand: Array<{
    season: string;
    demandIndex: number;
    projectedSales: number;
    growthRate: number;
  }>;
  productLifecycle: Array<{
    stage: string;
    count: number;
    capital: number;
    description: string;
    color: string;
  }>;
}

export interface IntelligenceChartsData {
  salesVelocity: {
    trend: Array<{ date: string; units: number; velocity: number }>;
    fastestProducts: Array<{ name: string; category: string; units_sold: number; daily_velocity: number }>;
    categoryVelocity: Array<{ category: string; units_sold: number; daily_velocity: number }>;
  };
  inventoryTurns: {
    overallTurnoverRatio: number;
    categoryTurns: Array<{ category: string; turnoverRatio: number; annualCOGS: number; currentInventoryCost: number }>;
    productTurns: Array<{ name: string; category: string; stock: number; cost_price: number; turnover_ratio: number }>;
  };
  grossMargins: {
    byProduct: Array<{ name: string; category: string; revenue: number; gross_profit: number; margin_percent: number }>;
    byCategory: Array<{ category: string; revenue: number; gross_profit: number; margin_percent: number }>;
    trend: Array<{ date: string; marginPercent: number; revenue: number; profit: number }>;
  };
  availability: {
    availabilityPercentage: number;
    healthyCount: number;
    lowCount: number;
    outOfStockCount: number;
    outOfStockItems: Array<{ name: string; category: string; reorderLevel: number; sellingPrice: number; estimatedLostRevenue: number }>;
    lowStockItems: Array<{ name: string; category: string; stock: number; reorderLevel: number; deficit: number }>;
  };
}

export interface DeadStockDiscountResult {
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
}
