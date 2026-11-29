import React, { useEffect, useState, useCallback } from 'react';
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
  FileText,
  Clock,
  Filter,
  RefreshCw,
  Layers,
  Calendar,
  Activity,
  BarChart2,
  PieChart as PieChartIcon,
  ChevronDown,
  ChevronUp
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
  Cell,
  BarChart,
  Bar,
  Legend,
  CartesianGrid,
  LineChart,
  Line
} from 'recharts';
import { StatCard } from '../components/common/StatCard';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { ChartExportWrapper } from '../components/common/ChartExportWrapper';
import { api } from '../services/api';
import {
  DashboardStats,
  FastMovingItem,
  SlowMovingItem,
  DashboardAnalytics
} from '../types';

const PIE_COLORS = ['#10b981', '#3b82f6', '#8b5cf6', '#f59e0b', '#ec4899', '#06b6d4', '#14b8a6', '#f43f5e'];

// Dark-mode custom tooltip style
const customTooltipStyle = {
  backgroundColor: '#090d16',
  borderColor: '#334155',
  borderRadius: '0.75rem',
  color: '#ffffff',
  fontSize: '12px',
  boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.6)'
};

// Compact custom label for Category Distribution pie chart with smaller percentage text
const renderCompactPieLabel = ({
  cx,
  cy,
  midAngle,
  innerRadius,
  outerRadius,
  percent
}: any) => {
  if (!percent || percent < 0.04) return null;
  const RADIAN = Math.PI / 180;
  const radius = innerRadius + (outerRadius - innerRadius) * 0.55;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);

  return (
    <text
      x={x}
      y={y}
      fill="#ffffff"
      textAnchor="middle"
      dominantBaseline="central"
      fontSize={10}
      fontWeight={600}
      style={{
        fontSize: '10px',
        fontWeight: '600',
        fill: '#ffffff',
        pointerEvents: 'none',
        textShadow: '0 1px 2px rgba(0,0,0,0.85)'
      }}
    >
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
};

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();

  // 1. Live Digital Clock State
  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Main stats
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  // 10 Visualizations Analytics State
  const [analytics, setAnalytics] = useState<DashboardAnalytics | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [showMoreAnalytics, setShowMoreAnalytics] = useState<boolean>(false);

  // Top Fast Moving Filters
  const [fastLimit, setFastLimit] = useState<number>(5);
  const [fastCategory, setFastCategory] = useState<string>('All');
  const [fastDateRange, setFastDateRange] = useState<string>('30days');
  const [fastProducts, setFastProducts] = useState<FastMovingItem[]>([]);
  const [fastLoading, setFastLoading] = useState(false);

  // Top Slow Moving Filters
  const [slowLimit, setSlowLimit] = useState<number>(5);
  const [slowCategory, setSlowCategory] = useState<string>('All');
  const [slowDateRange, setSlowDateRange] = useState<string>('30days');
  const [slowProducts, setSlowProducts] = useState<SlowMovingItem[]>([]);
  const [slowLoading, setSlowLoading] = useState(false);

  // Initial Load
  const loadDashboard = async () => {
    try {
      setLoading(true);
      const [statsRes, catRes, analyticsRes] = await Promise.all([
        api.dashboard.getStats(),
        api.products.getCategories(),
        api.dashboard.getAnalytics()
      ]);

      if (statsRes.success) {
        setStats(statsRes.stats);
      }
      if (catRes.success) {
        setCategories(catRes.categories || []);
      }
      if (analyticsRes.success) {
        setAnalytics(analyticsRes.analytics);
      }
    } catch (err) {
      console.error('Failed to load dashboard stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  // Fetch Fast Moving dynamically when filters change
  const fetchFastMoving = useCallback(async () => {
    try {
      setFastLoading(true);
      const res = await api.dashboard.getFastMoving({
        limit: fastLimit,
        category: fastCategory,
        dateRange: fastDateRange
      });
      if (res.success) {
        setFastProducts(res.products);
      }
    } catch (err) {
      console.error('Failed to load fast-moving products:', err);
    } finally {
      setFastLoading(false);
    }
  }, [fastLimit, fastCategory, fastDateRange]);

  useEffect(() => {
    fetchFastMoving();
  }, [fetchFastMoving]);

  // Fetch Slow Moving dynamically when filters change
  const fetchSlowMoving = useCallback(async () => {
    try {
      setSlowLoading(true);
      const res = await api.dashboard.getSlowMoving({
        limit: slowLimit,
        category: slowCategory,
        dateRange: slowDateRange
      });
      if (res.success) {
        setSlowProducts(res.products);
      }
    } catch (err) {
      console.error('Failed to load slow-moving products:', err);
    } finally {
      setSlowLoading(false);
    }
  }, [slowLimit, slowCategory, slowDateRange]);

  useEffect(() => {
    fetchSlowMoving();
  }, [fetchSlowMoving]);

  const refreshAnalytics = async () => {
    try {
      setAnalyticsLoading(true);
      const res = await api.dashboard.getAnalytics();
      if (res.success) {
        setAnalytics(res.analytics);
      }
    } catch (err) {
      console.error('Failed to refresh analytics:', err);
    } finally {
      setAnalyticsLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
        <div className="flex items-center gap-3 text-slate-400">
          <div className="w-5 h-5 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-sm font-medium">Loading store metrics & visual intelligence...</span>
        </div>
      </div>
    );
  }

  const categoryData = stats?.categorySales || [];

  return (
    <div className="space-y-6 pb-12 select-none">
      {/* Top Banner with Live Digital Clock & Health Score */}
      <div className="bg-gradient-to-r from-emerald-950/40 via-slate-900 to-indigo-950/40 border border-slate-800 rounded-2xl p-6 flex flex-col lg:flex-row items-center justify-between gap-6 shadow-xl">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 w-full lg:w-auto">
          {/* Health Score Pill */}
          <div className="relative flex items-center justify-center w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 shadow-lg shadow-emerald-500/10 shrink-0">
            <span className="text-2xl font-black">{stats?.healthScore?.overallScore ?? 84}</span>
            <span className="absolute -bottom-1 -right-1 text-[10px] font-black px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950">
              {stats?.healthScore?.grade ?? 'A'}
            </span>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-white">Retail Intelligence Hub</h2>
              <Badge variant="emerald">Optimal Store Operations</Badge>
            </div>
            <p className="text-xs text-slate-400 mt-1 max-w-xl">
              Real-time analytics engine tracking inventory turnover, velocity trends, margin performance, and sales forecasting.
            </p>
          </div>
        </div>

        {/* Live Digital Clock & Quick Actions */}
        <div className="flex flex-col sm:flex-row items-center gap-4 w-full lg:w-auto justify-end">
          {/* Live Clock Card */}
          <div className="bg-slate-950/80 border border-slate-700/70 rounded-xl px-4 py-2.5 flex items-center gap-3 shadow-inner">
            <div className="relative flex items-center justify-center">
              <Clock className="w-5 h-5 text-emerald-400" />
              <span className="absolute -top-1 -right-1 flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
            </div>
            <div>
              <div className="font-mono text-sm font-bold text-white tracking-wider">
                {currentTime.toLocaleTimeString('en-US', { hour12: true, hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </div>
              <div className="text-[10px] uppercase font-semibold text-slate-400 tracking-wider">
                {currentTime.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/recommendations')}
              className="flex items-center gap-1.5 text-xs"
            >
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <span>Insights</span>
            </Button>
            <Button
              size="sm"
              onClick={() => navigate('/billing')}
              className="flex items-center gap-1.5 text-xs"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>POS Counter</span>
            </Button>
          </div>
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

      {/* 5 Primary Analytical Charts (Default Clean Dashboard View) */}
      <div className="space-y-6">
        {/* Row 1: Sales & Profit Trajectory (col-span-2) & Category Distribution (col-span-1) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 1. Sales & Profit Trajectory */}
          <div className="lg:col-span-2">
            <ChartExportWrapper
              title="1. Sales & Profit Trajectory"
              subtitle="Daily revenue and gross profit trends (Last 14 days)"
              data={stats?.salesTrend || []}
              onRefresh={loadDashboard}
              heightClass="h-64"
              headerControls={
                <div className="flex items-center gap-3 text-xs mr-2">
                  <span className="flex items-center gap-1.5 text-slate-200">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                    Revenue
                  </span>
                  <span className="flex items-center gap-1.5 text-slate-200">
                    <span className="w-2.5 h-2.5 rounded-full bg-indigo-500"></span>
                    Gross Profit
                  </span>
                </div>
              }
            >
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats?.salesTrend || []} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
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
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.6} />
                  <XAxis
                    dataKey="date"
                    stroke="#94a3b8"
                    fontSize={11}
                    tickLine={false}
                    tickFormatter={(val) => val.slice(5)}
                  />
                  <YAxis
                    stroke="#94a3b8"
                    fontSize={11}
                    tickLine={false}
                    tickFormatter={(val) => `₹${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`}
                  />
                  <Tooltip
                    contentStyle={customTooltipStyle}
                    formatter={(value: any, name: string) => [`₹${Number(value).toLocaleString()}`, name]}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#10b981"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorRevenue)"
                    name="Revenue"
                  />
                  <Area
                    type="monotone"
                    dataKey="profit"
                    stroke="#6366f1"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorProfit)"
                    name="Gross Profit"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </ChartExportWrapper>
          </div>

          {/* 2. Category Distribution */}
          <ChartExportWrapper
            title="2. Category Distribution"
            subtitle="Revenue distribution across product categories"
            data={categoryData}
            onRefresh={loadDashboard}
            heightClass="h-auto"
          >
            <div className="w-full flex flex-col items-center">
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={42}
                      outerRadius={70}
                      paddingAngle={3}
                      dataKey="revenue"
                      nameKey="category"
                      label={renderCompactPieLabel}
                      labelLine={false}
                    >
                      {categoryData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ ...customTooltipStyle, color: '#ffffff', fontSize: '11px', padding: '6px 10px' }}
                      itemStyle={{ color: '#ffffff', fontSize: '11px' }}
                      labelStyle={{ color: '#ffffff', fontWeight: 'bold', fontSize: '11px' }}
                      formatter={(value: any) => [`₹${Number(value).toLocaleString()}`, 'Revenue']}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Custom Category Legend with Reduced Font Sizes for Percentages & Numbers */}
              <div className="w-full mt-2 space-y-1 max-h-24 overflow-y-auto pr-1">
                {categoryData.map((cat, index) => (
                  <div key={cat.category} className="flex items-center justify-between text-[11px] py-0.5">
                    <span className="flex items-center gap-1.5 text-slate-300 font-medium truncate max-w-[130px]">
                      <span
                        className="w-2 h-2 rounded-full shrink-0 shadow-sm"
                        style={{ backgroundColor: PIE_COLORS[index % PIE_COLORS.length] }}
                      />
                      <span className="text-slate-200 truncate">{cat.category}</span>
                    </span>
                    <span className="text-[11px] font-semibold font-mono text-slate-300 tracking-tight shrink-0">
                      ₹{cat.revenue.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </ChartExportWrapper>
        </div>

        {/* Row 2: Top-Selling Products, Sales Performance Analysis, Inventory Stock Analysis */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* 3. Top-Selling Products */}
          <ChartExportWrapper
            title="3. Top-Selling Products"
            subtitle="Products generating the highest sales"
            data={analytics?.topRevenueProducts || []}
            onRefresh={refreshAnalytics}
            heightClass="h-60"
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={(analytics?.topRevenueProducts || []).slice(0, 6)}
                margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.6} />
                <XAxis
                  dataKey="name"
                  stroke="#94a3b8"
                  fontSize={8}
                  tickLine={false}
                  tickFormatter={(n) => (n.length > 8 ? n.slice(0, 8) + '..' : n)}
                />
                <YAxis
                  stroke="#94a3b8"
                  fontSize={9}
                  tickLine={false}
                  tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`}
                />
                <Tooltip
                  contentStyle={customTooltipStyle}
                  formatter={(v: any) => [`₹${Number(v).toLocaleString()}`, 'Revenue']}
                />
                <Bar dataKey="revenue" fill="#10b981" radius={[6, 6, 0, 0]} name="Revenue (₹)" />
              </BarChart>
            </ResponsiveContainer>
          </ChartExportWrapper>

          {/* 4. Sales Performance Analysis */}
          <ChartExportWrapper
            title="4. Sales Performance Analysis"
            subtitle="Sales comparison across different periods"
            data={analytics?.monthlySalesTrend || []}
            onRefresh={refreshAnalytics}
            heightClass="h-60"
          >
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={analytics?.monthlySalesTrend || []}
                margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="monthPerfRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.6} />
                <XAxis dataKey="monthLabel" stroke="#94a3b8" fontSize={10} tickLine={false} />
                <YAxis
                  stroke="#94a3b8"
                  fontSize={10}
                  tickLine={false}
                  tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`}
                />
                <Tooltip
                  contentStyle={customTooltipStyle}
                  formatter={(v: any) => [`₹${Number(v).toLocaleString()}`, 'Revenue']}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  fill="url(#monthPerfRev)"
                  name="Monthly Revenue"
                />
              </AreaChart>
            </ResponsiveContainer>
          </ChartExportWrapper>

          {/* 5. Inventory Stock Analysis */}
          <ChartExportWrapper
            title="5. Inventory Stock Analysis"
            subtitle="Available stock, low-stock items, & out-of-stock"
            data={analytics?.stockAvailability?.data || []}
            onRefresh={refreshAnalytics}
            heightClass="h-60"
          >
            {analytics?.stockAvailability ? (
              <div className="w-full flex items-center justify-between h-full">
                <div className="h-44 w-1/2">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={analytics.stockAvailability.data}
                        cx="50%"
                        cy="50%"
                        innerRadius={32}
                        outerRadius={56}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {analytics.stockAvailability.data.map((entry, index) => (
                          <Cell key={`status-def-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={customTooltipStyle} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="w-1/2 pr-2 space-y-1.5 text-xs">
                  <div className="p-1.5 rounded-lg bg-slate-950/60 border border-slate-800">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-emerald-400 font-semibold text-[11px]">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" /> In Stock
                      </span>
                      <span className="font-bold text-white text-xs">{analytics.stockAvailability.healthyCount}</span>
                    </div>
                  </div>
                  <div className="p-1.5 rounded-lg bg-slate-950/60 border border-slate-800">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-amber-400 font-semibold text-[11px]">
                        <span className="w-2 h-2 rounded-full bg-amber-500" /> Low Stock
                      </span>
                      <span className="font-bold text-white text-xs">{analytics.stockAvailability.lowStockCount}</span>
                    </div>
                  </div>
                  <div className="p-1.5 rounded-lg bg-slate-950/60 border border-slate-800">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-rose-400 font-semibold text-[11px]">
                        <span className="w-2 h-2 rounded-full bg-rose-500" /> Out of Stock
                      </span>
                      <span className="font-bold text-white text-xs">{analytics.stockAvailability.outOfStockCount}</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                Loading stock analysis...
              </div>
            )}
          </ChartExportWrapper>
        </div>
      </div>

      {/* More Charts Functionality Toggle Button */}
      <div className="flex items-center justify-center py-2">
        <button
          type="button"
          onClick={() => setShowMoreAnalytics(!showMoreAnalytics)}
          className="group flex items-center gap-3 px-6 py-3 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-850 to-slate-900 border border-slate-700/80 hover:border-emerald-500/50 text-white font-semibold text-sm shadow-xl shadow-black/40 hover:shadow-emerald-500/10 hover:bg-slate-800 transition-all duration-300 cursor-pointer"
        >
          <div className="w-7 h-7 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 group-hover:scale-105 transition-transform">
            <BarChart2 className="w-4 h-4" />
          </div>
          <span>{showMoreAnalytics ? 'Show Less Analytics' : 'View More Analytics'}</span>
          <div className="w-6 h-6 rounded-lg bg-slate-800 flex items-center justify-center text-slate-400 group-hover:text-white transition-colors">
            {showMoreAnalytics ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </div>
        </button>
      </div>

      {/* Expanded Detailed Analytics Section */}
      {showMoreAnalytics && (
        <div className="space-y-6 pt-2 animate-in fade-in slide-in-from-top-4 duration-300">
          {/* Fast-Moving & Slow-Moving Products Section with Ranking & Filters */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Top Fast-Moving Products Card */}
            <Card>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-white tracking-tight">Top Fast-Moving Products</h3>
                    <Badge variant="emerald" size="sm">Velocity</Badge>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">Ranked by customer checkout demand</p>
                </div>

                {/* Ranking Options: Top 5, Top 10, Top 20 */}
                <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-700/80 p-0.5 rounded-xl">
                  {[5, 10, 20].map((num) => (
                    <button
                      key={num}
                      onClick={() => setFastLimit(num)}
                      className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all ${
                        fastLimit === num
                          ? 'bg-emerald-500 text-slate-950 shadow-sm'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Top {num}
                    </button>
                  ))}
                </div>
              </div>

              {/* Filters Bar: Category & Date Range */}
              <div className="flex flex-wrap items-center gap-2.5 mb-3 text-xs">
                <div className="flex items-center gap-1.5 bg-slate-800/80 border border-slate-700/70 rounded-lg px-2.5 py-1">
                  <Filter className="w-3.5 h-3.5 text-slate-400" />
                  <select
                    value={fastCategory}
                    onChange={(e) => setFastCategory(e.target.value)}
                    className="bg-transparent text-slate-200 focus:outline-none cursor-pointer"
                  >
                    <option value="All" className="bg-slate-900">All Categories</option>
                    {categories.map((c) => (
                      <option key={c} value={c} className="bg-slate-900">{c}</option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-1.5 bg-slate-800/80 border border-slate-700/70 rounded-lg px-2.5 py-1">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <select
                    value={fastDateRange}
                    onChange={(e) => setFastDateRange(e.target.value)}
                    className="bg-transparent text-slate-200 focus:outline-none cursor-pointer"
                  >
                    <option value="today" className="bg-slate-900">Today</option>
                    <option value="7days" className="bg-slate-900">Last 7 Days</option>
                    <option value="30days" className="bg-slate-900">Last 30 Days</option>
                    <option value="all" className="bg-slate-900">All Time</option>
                  </select>
                </div>

                <button
                  onClick={fetchFastMoving}
                  title="Refresh Fast Moving"
                  className="p-1 text-slate-400 hover:text-emerald-400 ml-auto transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${fastLoading ? 'animate-spin text-emerald-400' : ''}`} />
                </button>
              </div>

              {/* Fast Moving Table */}
              <div className="overflow-x-auto max-h-80 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-slate-900">
                    <tr className="border-b border-slate-800 text-slate-400 uppercase text-[10px]">
                      <th className="pb-2.5 font-semibold">Rank</th>
                      <th className="pb-2.5 font-semibold">Product</th>
                      <th className="pb-2.5 font-semibold">Category</th>
                      <th className="pb-2.5 font-semibold text-right">Units</th>
                      <th className="pb-2.5 font-semibold text-right">Revenue</th>
                      <th className="pb-2.5 font-semibold text-right">Profit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {fastProducts.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-400">
                          No fast-moving items found for this filter criteria.
                        </td>
                      </tr>
                    ) : (
                      fastProducts.map((prod, idx) => (
                        <tr key={prod.id} className="hover:bg-slate-800/40">
                          <td className="py-2.5 font-bold text-slate-400">#{idx + 1}</td>
                          <td className="py-2.5 font-medium text-slate-100 max-w-[160px] truncate">
                            {prod.name}
                          </td>
                          <td className="py-2.5 text-slate-400">{prod.category}</td>
                          <td className="py-2.5 text-right font-bold text-emerald-400">{prod.unitsSold}</td>
                          <td className="py-2.5 text-right font-semibold text-slate-100">
                            ₹{prod.revenue.toLocaleString()}
                          </td>
                          <td className="py-2.5 text-right font-semibold text-indigo-400">
                            ₹{prod.profit.toLocaleString()}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </Card>

            {/* Top Slow-Moving Products Card */}
            <Card>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-white tracking-tight">Top Slow-Moving Products</h3>
                    <Badge variant="amber" size="sm">Stagnant</Badge>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">Lowest inventory turnover and capital lockup</p>
                </div>

                {/* Ranking Options: Top 5, Top 10, Top 20 */}
                <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-700/80 p-0.5 rounded-xl">
                  {[5, 10, 20].map((num) => (
                    <button
                      key={num}
                      onClick={() => setSlowLimit(num)}
                      className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all ${
                        slowLimit === num
                          ? 'bg-amber-500 text-slate-950 shadow-sm'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Top {num}
                    </button>
                  ))}
                </div>
              </div>

              {/* Filters Bar: Category & Date Range */}
              <div className="flex flex-wrap items-center gap-2.5 mb-3 text-xs">
                <div className="flex items-center gap-1.5 bg-slate-800/80 border border-slate-700/70 rounded-lg px-2.5 py-1">
                  <Filter className="w-3.5 h-3.5 text-slate-400" />
                  <select
                    value={slowCategory}
                    onChange={(e) => setSlowCategory(e.target.value)}
                    className="bg-transparent text-slate-200 focus:outline-none cursor-pointer"
                  >
                    <option value="All" className="bg-slate-900">All Categories</option>
                    {categories.map((c) => (
                      <option key={c} value={c} className="bg-slate-900">{c}</option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-1.5 bg-slate-800/80 border border-slate-700/70 rounded-lg px-2.5 py-1">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <select
                    value={slowDateRange}
                    onChange={(e) => setSlowDateRange(e.target.value)}
                    className="bg-transparent text-slate-200 focus:outline-none cursor-pointer"
                  >
                    <option value="today" className="bg-slate-900">Today</option>
                    <option value="7days" className="bg-slate-900">Last 7 Days</option>
                    <option value="30days" className="bg-slate-900">Last 30 Days</option>
                    <option value="all" className="bg-slate-900">All Time</option>
                  </select>
                </div>

                <button
                  onClick={fetchSlowMoving}
                  title="Refresh Slow Moving"
                  className="p-1 text-slate-400 hover:text-amber-400 ml-auto transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${slowLoading ? 'animate-spin text-amber-400' : ''}`} />
                </button>
              </div>

              {/* Slow Moving Table */}
              <div className="overflow-x-auto max-h-80 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-slate-900">
                    <tr className="border-b border-slate-800 text-slate-400 uppercase text-[10px]">
                      <th className="pb-2.5 font-semibold">SKU</th>
                      <th className="pb-2.5 font-semibold">Product</th>
                      <th className="pb-2.5 font-semibold text-right">Idle Stock</th>
                      <th className="pb-2.5 font-semibold text-right">Capital Locked</th>
                      <th className="pb-2.5 font-semibold text-right">Days Inactive</th>
                      <th className="pb-2.5 font-semibold text-right">Units Sold</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {slowProducts.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-400">
                          No slow-moving inventory detected for this period.
                        </td>
                      </tr>
                    ) : (
                      slowProducts.map((prod) => (
                        <tr key={prod.id} className="hover:bg-slate-800/40">
                          <td className="py-2.5 font-mono text-slate-400 text-[11px]">{prod.sku}</td>
                          <td className="py-2.5 font-medium text-slate-100 max-w-[150px] truncate">
                            {prod.name}
                          </td>
                          <td className="py-2.5 text-right font-bold text-amber-400">{prod.stock}</td>
                          <td className="py-2.5 text-right font-semibold text-slate-200">
                            ₹{prod.capitalTiedUp.toLocaleString()}
                          </td>
                          <td className="py-2.5 text-right font-mono text-rose-400 font-semibold">
                            {prod.daysSinceLastSale}d
                          </td>
                          <td className="py-2.5 text-right font-bold text-slate-400">{prod.unitsSold}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>

          {/* Remaining Visualizations Grid */}
          <div className="pt-2">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
                  <BarChart2 className="w-5 h-5 text-emerald-400" />
                  Additional Detailed Analytics & Intelligence
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Deep-dive inventory aging, departmental yield, profit contribution, and seasonal cyclic trends
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={refreshAnalytics}
                disabled={analyticsLoading}
                className="flex items-center gap-1.5 text-xs"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-emerald-400 ${analyticsLoading ? 'animate-spin' : ''}`} />
                <span>Refresh Analytics</span>
              </Button>
            </div>

            {analytics && (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {/* 1. Revenue by Category */}
                <ChartExportWrapper
                  title="Revenue by Category"
                  subtitle="Departmental income contribution"
                  data={analytics.revenueByCategory}
                  onRefresh={refreshAnalytics}
                  heightClass="h-60"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.revenueByCategory} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.6} />
                      <XAxis dataKey="category" stroke="#94a3b8" fontSize={9} tickLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} tickFormatter={(v) => `₹${v >= 1000 ? `${(v/1000).toFixed(0)}k` : v}`} />
                      <Tooltip contentStyle={customTooltipStyle} formatter={(v: any) => [`₹${Number(v).toLocaleString()}`, 'Revenue']} />
                      <Bar dataKey="revenue" fill="#3b82f6" radius={[6, 6, 0, 0]} name="Revenue" />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartExportWrapper>

                {/* 2. Inventory Aging Analysis */}
                <ChartExportWrapper
                  title="Inventory Aging Analysis"
                  subtitle="Capital tied up by dormancy age bracket"
                  data={analytics.inventoryAging}
                  onRefresh={refreshAnalytics}
                  heightClass="h-60"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.inventoryAging} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.6} />
                      <XAxis dataKey="bracket" stroke="#94a3b8" fontSize={10} tickLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} tickFormatter={(v) => `₹${v >= 1000 ? `${(v/1000).toFixed(0)}k` : v}`} />
                      <Tooltip contentStyle={customTooltipStyle} formatter={(v: any, name: string) => [name === 'capitalTiedUp' ? `₹${Number(v).toLocaleString()}` : v, name === 'capitalTiedUp' ? 'Capital Locked' : 'Total Items']} />
                      <Bar dataKey="capitalTiedUp" fill="#f59e0b" radius={[6, 6, 0, 0]} name="Capital Locked (₹)" />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartExportWrapper>

                {/* 3. Profit Contribution by Product */}
                <ChartExportWrapper
                  title="Profit Contribution by Product"
                  subtitle="Highest gross profit contributors"
                  data={analytics.profitContribution}
                  onRefresh={refreshAnalytics}
                  heightClass="h-60"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={analytics.profitContribution.slice(0, 6)}
                      layout="vertical"
                      margin={{ top: 5, right: 15, left: 20, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.6} />
                      <XAxis type="number" stroke="#94a3b8" fontSize={9} tickLine={false} tickFormatter={(v) => `₹${v}`} />
                      <YAxis type="category" dataKey="name" stroke="#94a3b8" fontSize={9} tickLine={false} width={80} tickFormatter={(n) => n.slice(0, 12) + '..'} />
                      <Tooltip contentStyle={customTooltipStyle} formatter={(v: any) => [`₹${Number(v).toLocaleString()}`, 'Gross Profit']} />
                      <Bar dataKey="grossProfit" fill="#8b5cf6" radius={[0, 6, 6, 0]} name="Gross Profit" />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartExportWrapper>

                {/* 4. Inventory Value Distribution */}
                <ChartExportWrapper
                  title="Inventory Value Distribution"
                  subtitle="Cost valuation vs. Projected retail yield"
                  data={analytics.inventoryValueDistribution}
                  onRefresh={refreshAnalytics}
                  heightClass="h-60"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.inventoryValueDistribution} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.6} />
                      <XAxis dataKey="category" stroke="#94a3b8" fontSize={9} tickLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={9} tickLine={false} tickFormatter={(v) => `₹${v >= 1000 ? `${(v/1000).toFixed(0)}k` : v}`} />
                      <Tooltip contentStyle={customTooltipStyle} formatter={(v: any, name: string) => [`₹${Number(v).toLocaleString()}`, name]} />
                      <Bar dataKey="costValue" fill="#64748b" radius={[4, 4, 0, 0]} name="Cost Value" />
                      <Bar dataKey="retailValue" fill="#10b981" radius={[4, 4, 0, 0]} name="Retail Value" />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartExportWrapper>

                {/* 5. Category Performance Comparison */}
                <ChartExportWrapper
                  title="Category Performance Comparison"
                  subtitle="Units sold versus gross revenue per category"
                  data={analytics.categoryPerformance}
                  onRefresh={refreshAnalytics}
                  heightClass="h-60"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.categoryPerformance} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.6} />
                      <XAxis dataKey="category" stroke="#94a3b8" fontSize={9} tickLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={9} tickLine={false} />
                      <Tooltip contentStyle={customTooltipStyle} />
                      <Bar dataKey="unitsSold" fill="#ec4899" radius={[4, 4, 0, 0]} name="Units Sold" />
                      <Bar dataKey="ordersCount" fill="#06b6d4" radius={[4, 4, 0, 0]} name="Total Orders" />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartExportWrapper>

                {/* 6. Seasonal Demand Trend */}
                <ChartExportWrapper
                  title="Seasonal Demand Trend"
                  subtitle="Quarterly cyclic sales projection index"
                  data={analytics.seasonalDemand}
                  onRefresh={refreshAnalytics}
                  heightClass="h-60"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={analytics.seasonalDemand} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                      <defs>
                        <linearGradient id="seasonGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4} />
                          <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.6} />
                      <XAxis dataKey="season" stroke="#94a3b8" fontSize={9} tickLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={9} tickLine={false} domain={[80, 150]} />
                      <Tooltip contentStyle={customTooltipStyle} formatter={(v: any, name: string) => [name === 'demandIndex' ? `${v} pts` : `₹${Number(v).toLocaleString()}`, name]} />
                      <Area type="monotone" dataKey="demandIndex" stroke="#8b5cf6" strokeWidth={2.5} fill="url(#seasonGrad)" name="Demand Index" />
                    </AreaChart>
                  </ResponsiveContainer>
                </ChartExportWrapper>
              </div>
            )}

            {/* Product Lifecycle Analysis */}
            {analytics?.productLifecycle && (
              <div className="mt-6">
                <Card>
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-sm font-bold text-white tracking-tight flex items-center gap-2">
                        <Layers className="w-4 h-4 text-emerald-400" />
                        Product Lifecycle Stage Analysis
                      </h3>
                      <p className="text-xs text-slate-400">Inventory categorization by catalog lifecycle maturity and turnover health</p>
                    </div>
                    <Badge variant="blue">Catalog Lifecycle Distribution</Badge>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {analytics.productLifecycle.map((stage) => (
                      <div
                        key={stage.stage}
                        className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold" style={{ color: stage.color }}>{stage.stage}</span>
                            <span className="text-xs font-black text-white px-2 py-0.5 rounded bg-slate-800">{stage.count} SKUs</span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">{stage.description}</p>
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between">
                          <span className="text-[10px] text-slate-400 uppercase font-semibold">Tied Capital</span>
                          <span className="text-sm font-bold text-slate-100">₹{stage.capital.toLocaleString()}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            )}
          </div>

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

          {/* Bottom Show Less Button */}
          <div className="flex items-center justify-center pt-4 pb-2">
            <button
              type="button"
              onClick={() => {
                setShowMoreAnalytics(false);
                window.scrollTo({ top: 380, behavior: 'smooth' });
              }}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-slate-900 border border-slate-700 hover:border-emerald-500/50 text-slate-300 hover:text-white font-medium text-xs shadow-md transition-all cursor-pointer"
            >
              <ChevronUp className="w-4 h-4 text-emerald-400" />
              <span>Show Less (Collapse to 5 Default Charts)</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
