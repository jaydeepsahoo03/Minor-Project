import {
  User,
  Product,
  Sale,
  InventoryTransaction,
  DashboardStats,
  ForecastItem,
  DeadStockItem,
  ReorderRecommendation,
  RetailHealthScoreResult,
  FastMovingItem,
  SlowMovingItem,
  DashboardAnalytics,
  IntelligenceChartsData,
  DeadStockDiscountResult
} from '../types';

const BASE_URL = '/api';

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('retailiq_token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {})
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers
  });

  const data = await response.json();

  if (!response.ok || data.success === false) {
    throw new Error(data.error || `HTTP error! Status: ${response.status}`);
  }

  return data as T;
}

export const api = {
  auth: {
    login: (credentials: { username: string; password: string }) =>
      request<{ success: boolean; token: string; user: User }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(credentials)
      }),
    me: () => request<{ success: boolean; user: User }>('/auth/me'),
    updateProfile: (data: { fullName: string; email?: string | null; phone?: string | null; profilePicture?: string | null }) =>
      request<{ success: boolean; message: string; user: User }>('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify(data)
      }),
    forgotPassword: (email: string) =>
      request<{ success: boolean; message: string; resetToken?: string; resetUrl?: string }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email })
      }),
    resetPassword: (data: { token: string; newPassword: string }) =>
      request<{ success: boolean; message: string }>('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify(data)
      }),
    logout: () => request<{ success: boolean }>('/auth/logout', { method: 'POST' })
  },

  products: {
    getAll: (params?: { search?: string; category?: string; status?: string }) => {
      const query = new URLSearchParams();
      if (params?.search) query.append('search', params.search);
      if (params?.category) query.append('category', params.category);
      if (params?.status) query.append('status', params.status);
      return request<{ success: boolean; count: number; products: Product[] }>(`/products?${query.toString()}`);
    },
    getById: (id: number) => request<{ success: boolean; product: Product }>(`/products/${id}`),
    create: (data: Partial<Product>) =>
      request<{ success: boolean; product: Product }>('/products', {
        method: 'POST',
        body: JSON.stringify(data)
      }),
    update: (id: number, data: Partial<Product>) =>
      request<{ success: boolean; product: Product }>(`/products/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data)
      }),
    delete: (id: number) => request<{ success: boolean; message: string }>(`/products/${id}`, { method: 'DELETE' }),
    getCategories: () => request<{ success: boolean; categories: string[] }>('/products/categories')
  },

  inventory: {
    adjust: (data: { productId: number; type: string; quantityChange: number; reason: string }) =>
      request<{ success: boolean; product: Product; transaction: InventoryTransaction }>('/inventory/adjust', {
        method: 'POST',
        body: JSON.stringify(data)
      }),
    getTransactions: (params?: { productId?: number; type?: string; limit?: number; offset?: number }) => {
      const query = new URLSearchParams();
      if (params?.productId) query.append('productId', params.productId.toString());
      if (params?.type) query.append('type', params.type);
      if (params?.limit) query.append('limit', params.limit.toString());
      if (params?.offset) query.append('offset', params.offset.toString());
      return request<{ success: boolean; count: number; transactions: InventoryTransaction[] }>(`/inventory/transactions?${query.toString()}`);
    }
  },

  sales: {
    create: (data: any) =>
      request<{ success: boolean; message: string; sale: Sale }>('/sales', {
        method: 'POST',
        body: JSON.stringify(data)
      }),
    getAll: (params?: { startDate?: string; endDate?: string; customerId?: number; limit?: number }) => {
      const query = new URLSearchParams();
      if (params?.startDate) query.append('startDate', params.startDate);
      if (params?.endDate) query.append('endDate', params.endDate);
      if (params?.customerId) query.append('customerId', params.customerId.toString());
      if (params?.limit) query.append('limit', params.limit.toString());
      return request<{ success: boolean; count: number; sales: Sale[] }>(`/sales?${query.toString()}`);
    },
    getById: (id: number) => request<{ success: boolean; sale: Sale }>(`/sales/${id}`),
    getInvoicePdfUrl: (id: number) => {
      const token = localStorage.getItem('retailiq_token');
      return `${BASE_URL}/sales/${id}/invoice-pdf${token ? `?token=${encodeURIComponent(token)}` : ''}`;
    },
    downloadInvoicePdf: async (id: number, invoiceNumber?: string): Promise<void> => {
      const token = localStorage.getItem('retailiq_token');
      const headers: Record<string, string> = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`${BASE_URL}/sales/${id}/invoice-pdf`, {
        method: 'GET',
        headers
      });

      if (!response.ok) {
        let errorMsg = 'Failed to download PDF invoice';
        try {
          const errJson = await response.json();
          errorMsg = errJson.error || errorMsg;
        } catch {
          // non-json response
        }
        throw new Error(errorMsg);
      }

      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `Invoice-${invoiceNumber || id}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => window.URL.revokeObjectURL(blobUrl), 10000);
    },
    openInvoicePdf: async (id: number): Promise<void> => {
      const token = localStorage.getItem('retailiq_token');
      const headers: Record<string, string> = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`${BASE_URL}/sales/${id}/invoice-pdf`, {
        method: 'GET',
        headers
      });

      if (!response.ok) {
        let errorMsg = 'Failed to preview PDF invoice';
        try {
          const errJson = await response.json();
          errorMsg = errJson.error || errorMsg;
        } catch {
          // non-json response
        }
        throw new Error(errorMsg);
      }

      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      window.open(blobUrl, '_blank');
      setTimeout(() => window.URL.revokeObjectURL(blobUrl), 60000);
    },
    getPublicBill: (token: string) => request<{ success: boolean; sale: Sale }>(`/sales/public/${token}`),
    getPublicBillPdfUrl: (token: string) => `${BASE_URL}/sales/public/${token}/pdf`,
    downloadPublicBillPdf: async (token: string, invoiceNumber?: string): Promise<void> => {
      const response = await fetch(`${BASE_URL}/sales/public/${token}/pdf`, {
        method: 'GET'
      });

      if (!response.ok) {
        throw new Error('Failed to download public PDF receipt');
      }

      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `Invoice-${invoiceNumber || token}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => window.URL.revokeObjectURL(blobUrl), 10000);
    }
  },

  dashboard: {
    getStats: () => request<{ success: boolean; stats: DashboardStats }>('/dashboard/stats'),
    getFastMoving: (params?: { limit?: number; category?: string; dateRange?: string }) => {
      const query = new URLSearchParams();
      if (params?.limit) query.append('limit', params.limit.toString());
      if (params?.category) query.append('category', params.category);
      if (params?.dateRange) query.append('dateRange', params.dateRange);
      return request<{ success: boolean; count: number; products: FastMovingItem[] }>(`/dashboard/fast-moving?${query.toString()}`);
    },
    getSlowMoving: (params?: { limit?: number; category?: string; dateRange?: string }) => {
      const query = new URLSearchParams();
      if (params?.limit) query.append('limit', params.limit.toString());
      if (params?.category) query.append('category', params.category);
      if (params?.dateRange) query.append('dateRange', params.dateRange);
      return request<{ success: boolean; count: number; products: SlowMovingItem[] }>(`/dashboard/slow-moving?${query.toString()}`);
    },
    getAnalytics: () => request<{ success: boolean; analytics: DashboardAnalytics }>('/dashboard/analytics')
  },

  forecast: {
    getForecast: () => request<{ success: boolean; count: number; forecasts: ForecastItem[] }>('/forecast')
  },

  recommendations: {
    getAll: () =>
      request<{
        success: boolean;
        data: {
          lowStock: any[];
          deadStock: DeadStockItem[];
          reorders: ReorderRecommendation[];
          healthScore: RetailHealthScoreResult;
        };
      }>('/recommendations'),
    getHealthScore: () => request<{ success: boolean; healthScore: RetailHealthScoreResult }>('/recommendations/health-score'),
    getDeadStock: () => request<{ success: boolean; deadStock: DeadStockItem[] }>('/recommendations/dead-stock'),
    getReorders: () => request<{ success: boolean; reorders: ReorderRecommendation[] }>('/recommendations/reorders'),
    getLowStock: () => request<{ success: boolean; alerts: any[] }>('/recommendations/low-stock'),
    getIntelligenceCharts: () => request<{ success: boolean; charts: IntelligenceChartsData }>('/recommendations/intelligence-charts'),
    applyDeadStockDiscount: (data: { productIds: number[]; discountPercent: number }) =>
      request<{ success: boolean; message: string; data: DeadStockDiscountResult }>('/recommendations/apply-dead-stock-discount', {
        method: 'POST',
        body: JSON.stringify(data)
      })
  },

  reports: {
    getSales: (startDate?: string, endDate?: string) => {
      const query = new URLSearchParams();
      if (startDate) query.append('startDate', startDate);
      if (endDate) query.append('endDate', endDate);
      return request<{ success: boolean; summary: any; rows: any[] }>(`/reports/sales?${query.toString()}`);
    },
    getInventory: () => request<{ success: boolean; summary: any; categoryBreakdown: any[]; rows: any[] }>('/reports/inventory'),
    getProfit: (startDate?: string, endDate?: string) => {
      const query = new URLSearchParams();
      if (startDate) query.append('startDate', startDate);
      if (endDate) query.append('endDate', endDate);
      return request<{ success: boolean; summary: any; categorySummary: any[]; rows: any[] }>(`/reports/profit?${query.toString()}`);
    },
    getExportCsvUrl: (type: 'sales' | 'inventory' | 'profit', startDate?: string, endDate?: string) => {
      const token = localStorage.getItem('retailiq_token');
      const query = new URLSearchParams({ type });
      if (startDate) query.append('startDate', startDate);
      if (endDate) query.append('endDate', endDate);
      if (token) query.append('token', token);
      return `${BASE_URL}/reports/export-csv?${query.toString()}`;
    },
    downloadCsv: async (type: 'sales' | 'inventory' | 'profit', startDate?: string, endDate?: string): Promise<void> => {
      const token = localStorage.getItem('retailiq_token');
      const query = new URLSearchParams({ type });
      if (startDate) query.append('startDate', startDate);
      if (endDate) query.append('endDate', endDate);
      if (token) query.append('token', token);

      const headers: Record<string, string> = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`${BASE_URL}/reports/export-csv?${query.toString()}`, {
        method: 'GET',
        headers
      });

      if (!response.ok) {
        throw new Error(`Failed to export CSV: ${response.statusText}`);
      }

      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `${type}_report_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => window.URL.revokeObjectURL(blobUrl), 10000);
    }
  }
};
