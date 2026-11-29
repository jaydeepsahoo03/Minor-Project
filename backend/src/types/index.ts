export type UserRole = 'admin' | 'manager' | 'cashier';

export interface User {
  id: number;
  username: string;
  password_hash: string;
  full_name: string;
  role: UserRole;
  email?: string | null;
  phone?: string | null;
  profile_picture?: string | null;
  reset_token?: string | null;
  reset_token_expires?: string | null;
  is_active: number;
  created_at: string;
}

export interface UserResponse {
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
}

export interface Customer {
  id: number;
  name: string;
  phone?: string | null;
  email?: string | null;
  created_at: string;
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

export type InventoryTransactionType = 'SALE' | 'RESTOCK' | 'ADJUSTMENT' | 'DAMAGE' | 'RETURN';

export interface InventoryTransaction {
  id: number;
  product_id: number;
  product_name?: string;
  product_sku?: string;
  type: InventoryTransactionType;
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
}

export interface ForecastItem {
  productId: number;
  productName: string;
  sku: string;
  category: string;
  currentStock: number;
  reorderLevel: number;
  salesLast7Days: number;
  dailyVelocity: number; // 7-day moving average daily sales
  forecast7dDemand: number;
  forecast14dDemand: number;
  forecast30dDemand: number;
  daysToStockout: number; // currentStock / dailyVelocity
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
  capitalTiedUp: number; // stock * costPrice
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
  overallScore: number; // 0 to 100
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
