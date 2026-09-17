import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  DollarSign,
  TrendingUp,
  ShoppingCart,
  AlertTriangle,
  Sparkles,
  ArrowUpRight,
  Package,
  Boxes,
  Plus,
  FileText
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { StatCard } from '../components/common/StatCard';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { api } from '../services/api';
import { DashboardStats } from '../types';

const PIE_COLORS = ['#10b981', '#3b82f6', '#8b5cf6', '#f59e0b', '#ec4899', '#06b6d4'];

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const res = await api.dashboard.getStats();
        if (res.success) {
          setStats(res.stats);
        }
      } catch (err) {
        console.error('Failed to load dashboard stats:', err);
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
        <div className="flex items-center gap-3 text-slate-400">
          <div className="w-5 h-5 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-sm font-medium">Loading store metrics...</span>
        </div>
      </div>
    );
  }

  const categoryData = stats?.categorySales || [];

  return (
    <div className="space-y-6 pb-10">
      {/* Top Banner with Health Score & Quick Actions */}
      <div className="bg-gradient-to-r from-emerald-950/40 via-slate-900 to-indigo-950/40 border border-slate-800 rounded-2xl p-6 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl">
        <div className="flex items-center gap-4">
          <div className="relative flex items-center justify-center w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 shadow-lg shadow-emerald-500/10">
            <span className="text-2xl font-black">{stats?.healthScore?.overallScore ?? 84}</span>
            <span className="absolute -bottom-1 -right-1 text-[10px] font-black px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950">
              {stats?.healthScore?.grade ?? 'A'}
            </span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-white">Retail Health Score</h2>
              <Badge variant="emerald">Optimal Operations</Badge>
            </div>
            <p className="text-xs text-slate-400 mt-1 max-w-lg">
              Composite store operational efficiency based on sales velocity, active inventory turnover, and stock availability.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto justify-end">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/recommendations')}
            className="flex items-center gap-1.5"
          >
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <span>View Insights</span>
          </Button>
          <Button
            size="sm"
            onClick={() => navigate('/billing')}
            className="flex items-center gap-1.5"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>Open POS Counter</span>
          </Button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Today's Revenue"
          value={`₹${stats?.todaySales.toLocaleString() || '0'}`}
          subtitle="Net sales today"
          icon={DollarSign}
          color="emerald"
          trend={{ value: '14.2%', isPositive: true }}
        />
        <StatCard
          title="Today's Gross Profit"
          value={`₹${stats?.todayProfit.toLocaleString() || '0'}`}
          subtitle="Revenue minus COGS"
          icon={TrendingUp}
          color="blue"
          trend={{ value: '8.5%', isPositive: true }}
        />
        <StatCard
          title="Today's Orders"
          value={stats?.todayOrders || 0}
          subtitle="Counter bills generated"
          icon={ShoppingCart}
          color="purple"
        />
        <StatCard
          title="Low Stock Alerts"
          value={stats?.lowStockCount || 0}
          subtitle="Items below reorder level"
          icon={AlertTriangle}
          color={stats?.lowStockCount ? 'rose' : 'emerald'}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue & Profit Area Chart */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-white tracking-tight">Sales & Profit Trend</h3>
              <p className="text-xs text-slate-400">Daily financial trajectory (Last 14 days)</p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-slate-300">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                Revenue
              </span>
              <span className="flex items-center gap-1.5 text-slate-300">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-500"></span>
                Profit
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats?.salesTrend || []}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="date"
                  stroke="#64748b"
                  fontSize={11}
                  tickLine={false}
                  tickFormatter={(val) => val.slice(5)}
                />
                <YAxis
                  stroke="#64748b"
                  fontSize={11}
                  tickLine={false}
                  tickFormatter={(val) => `₹${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '0.75rem',
                    color: '#f8fafc',
                    fontSize: '12px'
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#10b981"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorRevenue)"
                  name="Revenue (₹)"
                />
                <Area
                  type="monotone"
                  dataKey="profit"
                  stroke="#6366f1"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorProfit)"
                  name="Gross Profit (₹)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Category Revenue Breakdown */}
        <Card>
          <div className="mb-4">
            <h3 className="text-sm font-bold text-white tracking-tight">Category Distribution</h3>
            <p className="text-xs text-slate-400">Revenue split across store departments</p>
          </div>

          <div className="h-48 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={75}
                  paddingAngle={4}
                  dataKey="revenue"
                  nameKey="category"
                >
                  {categoryData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '0.75rem',
                    color: '#f8fafc',
                    fontSize: '11px'
                  }}
                  formatter={(value: any) => [`₹${Number(value).toLocaleString()}`, 'Revenue']}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-2 space-y-1.5 max-h-24 overflow-y-auto pr-1">
            {categoryData.map((cat, index) => (
              <div key={cat.category} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-slate-300 truncate">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: PIE_COLORS[index % PIE_COLORS.length] }}
                  />
                  {cat.category}
                </span>
                <span className="font-semibold text-slate-200">₹{cat.revenue.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Tables Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top 5 Bestsellers */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-white tracking-tight">Top Fast-Moving Products</h3>
              <p className="text-xs text-slate-400">Ranked by units sold</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/products')}
              className="text-xs text-emerald-400"
            >
              Catalog <ArrowUpRight className="w-3.5 h-3.5 ml-1" />
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 uppercase text-[10px]">
                  <th className="pb-2.5 font-semibold">Product</th>
                  <th className="pb-2.5 font-semibold">Category</th>
                  <th className="pb-2.5 font-semibold text-right">Units</th>
                  <th className="pb-2.5 font-semibold text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {stats?.topProducts?.map((prod) => (
                  <tr key={prod.id} className="hover:bg-slate-800/40">
                    <td className="py-2.5 font-medium text-slate-200 max-w-[180px] truncate">
                      {prod.name}
                    </td>
                    <td className="py-2.5 text-slate-400">{prod.category}</td>
                    <td className="py-2.5 text-right font-semibold text-emerald-400">{prod.unitsSold}</td>
                    <td className="py-2.5 text-right font-semibold text-slate-100">
                      ₹{prod.revenue.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Recent Checkout Transactions */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-white tracking-tight">Recent POS Transactions</h3>
              <p className="text-xs text-slate-400">Live cashier bills generated</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/reports')}
              className="text-xs text-emerald-400"
            >
              Sales Log <ArrowUpRight className="w-3.5 h-3.5 ml-1" />
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 uppercase text-[10px]">
                  <th className="pb-2.5 font-semibold">Invoice #</th>
                  <th className="pb-2.5 font-semibold">Customer</th>
                  <th className="pb-2.5 font-semibold">Payment</th>
                  <th className="pb-2.5 font-semibold text-right">Amount</th>
                  <th className="pb-2.5 font-semibold text-center w-8">PDF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {stats?.recentSales?.map((sale) => (
                  <tr key={sale.id} className="hover:bg-slate-800/40">
                    <td className="py-2.5 font-mono text-emerald-400 font-medium">
                      {sale.invoiceNumber}
                    </td>
                    <td className="py-2.5 text-slate-300 max-w-[130px] truncate">{sale.customerName}</td>
                    <td className="py-2.5">
                      <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded bg-slate-700/60 text-slate-300">
                        {sale.paymentMethod}
                      </span>
                    </td>
                    <td className="py-2.5 text-right font-bold text-slate-100">
                      ₹{sale.totalAmount.toFixed(2)}
                    </td>
                    <td className="py-2.5 text-center">
                      <button
                        onClick={() => api.sales.downloadInvoicePdf(sale.id, sale.invoiceNumber)}
                        className="p-1 text-slate-400 hover:text-emerald-400 hover:bg-slate-800 rounded transition-colors inline-flex items-center"
                        title={`Download PDF invoice for ${sale.invoiceNumber}`}
                      >
                        <FileText className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
};
