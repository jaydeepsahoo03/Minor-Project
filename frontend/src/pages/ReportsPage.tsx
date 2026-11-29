import React, { useEffect, useState } from 'react';
import {
  Download,
  Calendar,
  RefreshCw,
  FileText,
  AlertCircle
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid
} from 'recharts';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { ChartExportWrapper } from '../components/common/ChartExportWrapper';
import { api } from '../services/api';

const customTooltipStyle = {
  backgroundColor: '#090d16',
  borderColor: '#334155',
  borderRadius: '0.75rem',
  color: '#ffffff',
  fontSize: '12px',
  boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.6)'
};

const formatCurrency = (val: any): string => {
  const num = Number(val);
  return isNaN(num) ? '₹0.00' : `₹${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const formatCurrencyWhole = (val: any): string => {
  const num = Number(val);
  return isNaN(num) ? '₹0' : `₹${Math.round(num).toLocaleString('en-IN')}`;
};

const formatNumber = (val: any): string => {
  const num = Number(val);
  return isNaN(num) ? '0' : num.toLocaleString('en-IN');
};

const formatPercent = (val: any): string => {
  const num = Number(val);
  return isNaN(num) ? '0%' : `${num.toFixed(1)}%`;
};

export const ReportsPage: React.FC = () => {
  const [reportType, setReportType] = useState<'sales' | 'inventory' | 'profit'>('sales');
  const [loadedReportType, setLoadedReportType] = useState<'sales' | 'inventory' | 'profit' | null>(null);
  const [dateRange, setDateRange] = useState<'today' | '7days' | '30days' | 'all'>('30days');
  const [reportData, setReportData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getDateFilterParams = () => {
    if (dateRange === 'all') return {};

    const now = new Date();
    const start = new Date();

    if (dateRange === 'today') {
      start.setHours(0, 0, 0, 0);
    } else if (dateRange === '7days') {
      start.setDate(now.getDate() - 7);
    } else if (dateRange === '30days') {
      start.setDate(now.getDate() - 30);
    }

    return {
      startDate: start.toISOString().replace('T', ' ').substring(0, 19),
      endDate: now.toISOString().replace('T', ' ').substring(0, 19)
    };
  };

  const fetchReport = async () => {
    try {
      setLoading(true);
      setError(null);
      const params = getDateFilterParams();

      if (reportType === 'sales') {
        const res = await api.reports.getSales(params.startDate, params.endDate);
        if (res.success) {
          setReportData(res);
          setLoadedReportType('sales');
        } else {
          throw new Error('Failed to retrieve sales report data.');
        }
      } else if (reportType === 'inventory') {
        const res = await api.reports.getInventory();
        if (res.success) {
          setReportData(res);
          setLoadedReportType('inventory');
        } else {
          throw new Error('Failed to retrieve inventory valuation data.');
        }
      } else if (reportType === 'profit') {
        const res = await api.reports.getProfit(params.startDate, params.endDate);
        if (res.success) {
          setReportData(res);
          setLoadedReportType('profit');
        } else {
          throw new Error('Failed to retrieve profitability margin data.');
        }
      }
    } catch (err: any) {
      console.error('Error fetching report:', err);
      setError(err?.message || 'Error communicating with report aggregation service.');
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (type: 'sales' | 'inventory' | 'profit') => {
    if (type === reportType) return;
    setReportType(type);
    setReportData(null);
    setLoadedReportType(null);
    setLoading(true);
    setError(null);
  };

  useEffect(() => {
    fetchReport();
  }, [reportType, dateRange]);

  const handleExportCsv = async () => {
    try {
      setExporting(true);
      const params = getDateFilterParams();
      await api.reports.downloadCsv(reportType, params.startDate, params.endDate);
    } catch (err) {
      console.error('Download CSV failed, falling back to URL open:', err);
      const params = getDateFilterParams();
      const url = api.reports.getExportCsvUrl(reportType, params.startDate, params.endDate);
      window.open(url, '_blank');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6 pb-12 select-none">
      {/* Action Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        {/* Report Selector Pills */}
        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto">
          <button
            onClick={() => handleTabChange('sales')}
            className={`px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
              reportType === 'sales'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20 font-bold'
                : 'bg-slate-800 text-slate-300 hover:text-white border border-slate-700/60'
            }`}
          >
            Sales Report
          </button>
          <button
            onClick={() => handleTabChange('inventory')}
            className={`px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
              reportType === 'inventory'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20 font-bold'
                : 'bg-slate-800 text-slate-300 hover:text-white border border-slate-700/60'
            }`}
          >
            Inventory Valuation
          </button>
          <button
            onClick={() => handleTabChange('profit')}
            className={`px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
              reportType === 'profit'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20 font-bold'
                : 'bg-slate-800 text-slate-300 hover:text-white border border-slate-700/60'
            }`}
          >
            Profitability Margins
          </button>
        </div>

        {/* Date Filter & Export Button */}
        <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
          {reportType !== 'inventory' && (
            <div className="flex items-center gap-1.5 bg-slate-800 border border-slate-700/80 rounded-xl px-3 py-1.5 text-xs text-slate-200">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value as any)}
                className="bg-transparent text-slate-200 focus:outline-none cursor-pointer"
              >
                <option value="today" className="bg-slate-900">Today</option>
                <option value="7days" className="bg-slate-900">Last 7 Days</option>
                <option value="30days" className="bg-slate-900">Last 30 Days</option>
                <option value="all" className="bg-slate-900">All Historical Time</option>
              </select>
            </div>
          )}

          <button
            onClick={fetchReport}
            title="Refresh Report"
            className="p-2 bg-slate-800 border border-slate-700/80 hover:bg-slate-750 text-slate-300 hover:text-emerald-400 rounded-xl transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-emerald-400' : ''}`} />
          </button>

          <Button
            onClick={handleExportCsv}
            disabled={exporting}
            variant="outline"
            className="flex items-center gap-1.5 text-xs py-2"
          >
            <Download className={`w-4 h-4 text-emerald-400 ${exporting ? 'animate-bounce' : ''}`} />
            <span>{exporting ? 'Exporting...' : 'Export CSV'}</span>
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="py-24 text-center text-slate-400 text-sm">
          <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
          Aggregating store financial and inventory data...
        </div>
      ) : error ? (
        <div className="p-8 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-center max-w-lg mx-auto">
          <AlertCircle className="w-8 h-8 text-rose-400 mx-auto mb-3" />
          <h3 className="text-white font-semibold text-sm mb-1">Failed to aggregate report data</h3>
          <p className="text-slate-400 text-xs mb-4">{error}</p>
          <Button size="sm" onClick={fetchReport} className="inline-flex items-center gap-1.5">
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </Button>
        </div>
      ) : loadedReportType === reportType && reportData ? (
        <div className="space-y-6">
          {/* Summary KPIs */}
          {reportType === 'sales' && reportData?.summary && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <span className="text-[10px] font-semibold uppercase text-slate-400">Total Gross Sales</span>
                <h3 className="text-xl font-bold text-white mt-1">{formatCurrencyWhole(reportData.summary.totalSales)}</h3>
                <p className="text-[11px] text-slate-400 mt-1">{formatNumber(reportData.summary.ordersCount)} total orders</p>
              </Card>
              <Card>
                <span className="text-[10px] font-semibold uppercase text-slate-400">Gross Profit</span>
                <h3 className="text-xl font-bold text-emerald-400 mt-1">{formatCurrencyWhole(reportData.summary.totalProfit)}</h3>
                <p className="text-[11px] text-slate-400 mt-1">Total revenue minus COGS</p>
              </Card>
              <Card>
                <span className="text-[10px] font-semibold uppercase text-slate-400">GST Collected</span>
                <h3 className="text-xl font-bold text-blue-400 mt-1">{formatCurrencyWhole(reportData.summary.totalTax)}</h3>
                <p className="text-[11px] text-slate-400 mt-1">Government tax balance</p>
              </Card>
              <Card>
                <span className="text-[10px] font-semibold uppercase text-slate-400">Promotions Given</span>
                <h3 className="text-xl font-bold text-amber-400 mt-1">{formatCurrencyWhole(reportData.summary.totalDiscount)}</h3>
                <p className="text-[11px] text-slate-400 mt-1">Discounts granted</p>
              </Card>
            </div>
          )}

          {reportType === 'inventory' && reportData?.summary && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <span className="text-[10px] font-semibold uppercase text-slate-400">Cost Valuation</span>
                <h3 className="text-xl font-bold text-white mt-1">{formatCurrencyWhole(reportData.summary.totalCostValue)}</h3>
                <p className="text-[11px] text-slate-400 mt-1">SUM(stock * cost_price)</p>
              </Card>
              <Card>
                <span className="text-[10px] font-semibold uppercase text-slate-400">Retail Yield Valuation</span>
                <h3 className="text-xl font-bold text-emerald-400 mt-1">{formatCurrencyWhole(reportData.summary.totalRetailValue)}</h3>
                <p className="text-[11px] text-slate-400 mt-1">SUM(stock * selling_price)</p>
              </Card>
              <Card>
                <span className="text-[10px] font-semibold uppercase text-slate-400">Potential Gross Profit</span>
                <h3 className="text-xl font-bold text-blue-400 mt-1">{formatCurrencyWhole(reportData.summary.potentialProfit)}</h3>
                <p className="text-[11px] text-slate-400 mt-1">Unrealized margin: {formatPercent(reportData.summary.unrealizedMarginPercent)}</p>
              </Card>
              <Card>
                <span className="text-[10px] font-semibold uppercase text-slate-400">Active SKUs & Units</span>
                <h3 className="text-xl font-bold text-purple-400 mt-1">{formatNumber(reportData.summary.totalSKUs)} SKUs</h3>
                <p className="text-[11px] text-slate-400 mt-1">{formatNumber(reportData.summary.totalUnits)} physical items in stock</p>
              </Card>
            </div>
          )}

          {reportType === 'profit' && reportData?.summary && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <span className="text-[10px] font-semibold uppercase text-slate-400">Total Sales Revenue</span>
                <h3 className="text-xl font-bold text-white mt-1">{formatCurrencyWhole(reportData.summary.totalRevenue)}</h3>
                <p className="text-[11px] text-slate-400 mt-1">{formatNumber(reportData.summary.totalUnitsSold)} items sold</p>
              </Card>
              <Card>
                <span className="text-[10px] font-semibold uppercase text-slate-400">Cost of Goods (COGS)</span>
                <h3 className="text-xl font-bold text-slate-300 mt-1">{formatCurrencyWhole(reportData.summary.totalCOGS)}</h3>
                <p className="text-[11px] text-slate-400 mt-1">Wholesale replacement cost</p>
              </Card>
              <Card>
                <span className="text-[10px] font-semibold uppercase text-slate-400">Net Gross Profit</span>
                <h3 className="text-xl font-bold text-emerald-400 mt-1">{formatCurrencyWhole(reportData.summary.totalGrossProfit)}</h3>
                <p className="text-[11px] text-slate-400 mt-1">Revenue minus COGS</p>
              </Card>
              <Card>
                <span className="text-[10px] font-semibold uppercase text-slate-400">Overall Margin %</span>
                <h3 className="text-xl font-bold text-purple-400 mt-1">{formatPercent(reportData.summary.overallMarginPercent)}</h3>
                <p className="text-[11px] text-slate-400 mt-1">Gross Profit / Revenue</p>
              </Card>
            </div>
          )}

          {/* Interactive Report Visualizations with ChartExportWrapper */}
          {reportType === 'inventory' && Array.isArray(reportData?.categoryBreakdown) && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <ChartExportWrapper
                title="Category Valuation Breakdown"
                subtitle="Cost valuation vs. projected retail valuation by category"
                data={reportData.categoryBreakdown}
                onRefresh={fetchReport}
                heightClass="h-64"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={reportData.categoryBreakdown} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.6} />
                    <XAxis dataKey="category" stroke="#94a3b8" fontSize={9} tickLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={9} tickLine={false} tickFormatter={(v) => `₹${v >= 1000 ? `${(v/1000).toFixed(0)}k` : v}`} />
                    <Tooltip contentStyle={customTooltipStyle} formatter={(v: any, name: string) => [`₹${Number(v || 0).toLocaleString('en-IN')}`, name]} />
                    <Bar dataKey="costValue" fill="#64748b" radius={[4, 4, 0, 0]} name="Cost Value" />
                    <Bar dataKey="retailValue" fill="#10b981" radius={[4, 4, 0, 0]} name="Retail Value" />
                  </BarChart>
                </ResponsiveContainer>
              </ChartExportWrapper>

              <ChartExportWrapper
                title="Department Potential Profit & Margin %"
                subtitle="Unrealized gross profit contribution per department"
                data={reportData.categoryBreakdown}
                onRefresh={fetchReport}
                heightClass="h-64"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={reportData.categoryBreakdown} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.6} />
                    <XAxis dataKey="category" stroke="#94a3b8" fontSize={9} tickLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={9} tickLine={false} tickFormatter={(v) => `₹${v >= 1000 ? `${(v/1000).toFixed(0)}k` : v}`} />
                    <Tooltip
                      contentStyle={customTooltipStyle}
                      formatter={(v: any, name: string) => [
                        name === 'profit' || name === 'Potential Profit' ? `₹${Number(v || 0).toLocaleString('en-IN')}` : `${v}%`,
                        name === 'profit' || name === 'Potential Profit' ? 'Potential Profit' : 'Margin %'
                      ]}
                    />
                    <Bar dataKey="profit" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Potential Profit" />
                  </BarChart>
                </ResponsiveContainer>
              </ChartExportWrapper>
            </div>
          )}

          {reportType === 'profit' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {Array.isArray(reportData?.categorySummary) && (
                <ChartExportWrapper
                  title="Category Profitability Comparison"
                  subtitle="Gross profit & revenue performance across store departments"
                  data={reportData.categorySummary}
                  onRefresh={fetchReport}
                  heightClass="h-64"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={reportData.categorySummary} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.6} />
                      <XAxis dataKey="category" stroke="#94a3b8" fontSize={9} tickLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={9} tickLine={false} tickFormatter={(v) => `₹${v >= 1000 ? `${(v/1000).toFixed(0)}k` : v}`} />
                      <Tooltip contentStyle={customTooltipStyle} formatter={(v: any, name: string) => [`₹${Number(v || 0).toLocaleString('en-IN')}`, name]} />
                      <Bar dataKey="revenue" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Revenue" />
                      <Bar dataKey="profit" fill="#10b981" radius={[4, 4, 0, 0]} name="Gross Profit" />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartExportWrapper>
              )}

              {Array.isArray(reportData?.rows) && (
                <ChartExportWrapper
                  title="Top Product Profit Contributors"
                  subtitle="Individual SKU gross profit generated in this period"
                  data={reportData.rows.slice(0, 8)}
                  onRefresh={fetchReport}
                  heightClass="h-64"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={reportData.rows.slice(0, 8)} layout="vertical" margin={{ top: 5, right: 15, left: 15, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.6} />
                      <XAxis type="number" stroke="#94a3b8" fontSize={9} tickLine={false} tickFormatter={(v) => `₹${v}`} />
                      <YAxis type="category" dataKey="product_name" stroke="#94a3b8" fontSize={9} tickLine={false} width={85} tickFormatter={(n) => (n ? String(n).slice(0, 12) + '..' : '')} />
                      <Tooltip contentStyle={customTooltipStyle} formatter={(v: any) => [`₹${Number(v || 0).toLocaleString('en-IN')}`, 'Gross Profit']} />
                      <Bar dataKey="gross_profit" fill="#8b5cf6" radius={[0, 4, 4, 0]} name="Gross Profit" />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartExportWrapper>
              )}
            </div>
          )}

          {/* Detailed Data Table */}
          <Card>
            <div className="overflow-x-auto">
              {reportType === 'sales' && (
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 uppercase text-[10px]">
                      <th className="pb-3 font-semibold">Invoice #</th>
                      <th className="pb-3 font-semibold">Date & Time</th>
                      <th className="pb-3 font-semibold">Customer</th>
                      <th className="pb-3 font-semibold">Payment</th>
                      <th className="pb-3 font-semibold text-right">Subtotal</th>
                      <th className="pb-3 font-semibold text-right">GST</th>
                      <th className="pb-3 font-semibold text-right">Total</th>
                      <th className="pb-3 font-semibold text-right">Profit</th>
                      <th className="pb-3 font-semibold text-center">PDF</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {Array.isArray(reportData?.rows) && reportData.rows.length > 0 ? (
                      reportData.rows.map((row: any) => (
                        <tr key={row.id} className="hover:bg-slate-800/40">
                          <td className="py-3 font-mono text-emerald-400">{row.invoice_number}</td>
                          <td className="py-3 text-slate-400 whitespace-nowrap">{new Date(row.created_at).toLocaleString()}</td>
                          <td className="py-3 text-slate-200">{row.customer_name}</td>
                          <td className="py-3 uppercase font-semibold text-slate-400 text-[10px]">{row.payment_method}</td>
                          <td className="py-3 text-right text-slate-300">{formatCurrency(row.subtotal)}</td>
                          <td className="py-3 text-right text-slate-400">{formatCurrency(row.tax_amount)}</td>
                          <td className="py-3 text-right font-bold text-white">{formatCurrency(row.total_amount)}</td>
                          <td className="py-3 text-right font-semibold text-emerald-400">{formatCurrency(row.gross_profit)}</td>
                          <td className="py-3 text-center">
                            <button
                              onClick={() => api.sales.downloadInvoicePdf(row.id, row.invoice_number)}
                              className="p-1.5 text-slate-400 hover:text-emerald-400 hover:bg-slate-800 rounded-lg transition-colors inline-flex items-center gap-1"
                              title={`Download PDF invoice for ${row.invoice_number}`}
                            >
                              <FileText className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={9} className="py-12 text-center text-slate-500 text-xs">
                          No sales transactions found for the selected time range.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              )}

              {reportType === 'inventory' && (
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 uppercase text-[10px]">
                      <th className="pb-3 font-semibold">SKU</th>
                      <th className="pb-3 font-semibold">Product Name</th>
                      <th className="pb-3 font-semibold">Category</th>
                      <th className="pb-3 font-semibold text-right">Stock</th>
                      <th className="pb-3 font-semibold text-right">Cost Price</th>
                      <th className="pb-3 font-semibold text-right">Selling Price</th>
                      <th className="pb-3 font-semibold text-right">Cost Value</th>
                      <th className="pb-3 font-semibold text-right">Retail Value</th>
                      <th className="pb-3 font-semibold text-right">Potential Margin</th>
                      <th className="pb-3 font-semibold text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {Array.isArray(reportData?.rows) && reportData.rows.length > 0 ? (
                      reportData.rows.map((row: any) => (
                        <tr key={row.id} className="hover:bg-slate-800/40">
                          <td className="py-3 font-mono text-slate-400">{row.sku}</td>
                          <td className="py-3 font-medium text-slate-200 max-w-[200px] truncate">{row.name}</td>
                          <td className="py-3 text-slate-400">{row.category}</td>
                          <td className="py-3 text-right font-bold text-slate-100">{formatNumber(row.stock)} {row.unit || ''}</td>
                          <td className="py-3 text-right text-slate-400">{formatCurrency(row.cost_price)}</td>
                          <td className="py-3 text-right text-slate-200">{formatCurrency(row.selling_price)}</td>
                          <td className="py-3 text-right text-slate-300">{formatCurrency(row.total_cost_value)}</td>
                          <td className="py-3 text-right font-bold text-emerald-400">{formatCurrency(row.total_retail_value)}</td>
                          <td className="py-3 text-right font-bold text-purple-400">{formatPercent(row.margin_percent)}</td>
                          <td className="py-3 text-center">
                            <Badge variant={row.stock_status === 'HEALTHY' ? 'emerald' : row.stock_status === 'LOW_STOCK' ? 'amber' : 'rose'} size="sm">
                              {row.stock_status}
                            </Badge>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={10} className="py-12 text-center text-slate-500 text-xs">
                          No inventory items registered in catalog.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              )}

              {reportType === 'profit' && (
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 uppercase text-[10px]">
                      <th className="pb-3 font-semibold">Product Name</th>
                      <th className="pb-3 font-semibold">Category</th>
                      <th className="pb-3 font-semibold text-right">Cost Price</th>
                      <th className="pb-3 font-semibold text-right">Selling Price</th>
                      <th className="pb-3 font-semibold text-right">Units Sold</th>
                      <th className="pb-3 font-semibold text-right">Revenue</th>
                      <th className="pb-3 font-semibold text-right">COGS</th>
                      <th className="pb-3 font-semibold text-right">Gross Profit</th>
                      <th className="pb-3 font-semibold text-right">Margin %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {Array.isArray(reportData?.rows) && reportData.rows.length > 0 ? (
                      reportData.rows.map((row: any) => (
                        <tr key={row.product_id} className="hover:bg-slate-800/40">
                          <td className="py-3 font-medium text-slate-200 max-w-[220px] truncate">{row.product_name}</td>
                          <td className="py-3 text-slate-400">{row.category}</td>
                          <td className="py-3 text-right text-slate-400">{formatCurrency(row.cost_price)}</td>
                          <td className="py-3 text-right text-slate-300">{formatCurrency(row.selling_price)}</td>
                          <td className="py-3 text-right font-semibold text-slate-300">{formatNumber(row.units_sold)}</td>
                          <td className="py-3 text-right font-semibold text-slate-100">{formatCurrency(row.total_revenue)}</td>
                          <td className="py-3 text-right text-slate-400">{formatCurrency(row.total_cogs)}</td>
                          <td className="py-3 text-right font-bold text-emerald-400">{formatCurrency(row.gross_profit)}</td>
                          <td className="py-3 text-right font-bold text-purple-400">{formatPercent(row.margin_percent)}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={9} className="py-12 text-center text-slate-500 text-xs">
                          No product sales records recorded for this time range.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              )}
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  );
};
