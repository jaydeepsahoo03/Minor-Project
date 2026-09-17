import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  TrendingUp,
  AlertOctagon,
  RefreshCw,
  Clock,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  DollarSign,
  Package,
  Layers,
  BarChart3,
  Percent,
  CheckSquare,
  Square,
  Zap,
  Tag,
  Eye,
  AlertTriangle
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import { Input } from '../components/common/Input';
import { ChartExportWrapper } from '../components/common/ChartExportWrapper';
import { api } from '../services/api';
import {
  ForecastItem,
  DeadStockItem,
  ReorderRecommendation,
  RetailHealthScoreResult,
  IntelligenceChartsData,
  DeadStockDiscountResult
} from '../types';

const customTooltipStyle = {
  backgroundColor: '#090d16',
  borderColor: '#334155',
  borderRadius: '0.75rem',
  color: '#ffffff',
  fontSize: '12px',
  boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.6)'
};

export const RecommendationsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'health' | 'reorders' | 'forecast' | 'deadstock'>('health');
  const [healthScore, setHealthScore] = useState<RetailHealthScoreResult | null>(null);
  const [forecasts, setForecasts] = useState<ForecastItem[]>([]);
  const [deadStock, setDeadStock] = useState<DeadStockItem[]>([]);
  const [reorders, setReorders] = useState<ReorderRecommendation[]>([]);
  const [intelligenceCharts, setIntelligenceCharts] = useState<IntelligenceChartsData | null>(null);
  const [loading, setLoading] = useState(true);

  // Intelligence metric modal state
  const [activeMetricModal, setActiveMetricModal] = useState<'velocity' | 'turns' | 'margins' | 'availability' | null>(null);

  // Quick Restock action modal
  const [quickRestockItem, setQuickRestockItem] = useState<ReorderRecommendation | null>(null);
  const [restockQty, setRestockQty] = useState<number>(10);
  const [restockSuccess, setRestockSuccess] = useState<string | null>(null);

  // Apply Discount to Dead Stock Modal
  const [discountModalOpen, setDiscountModalOpen] = useState(false);
  const [selectedDeadStockIds, setSelectedDeadStockIds] = useState<number[]>([]);
  const [discountPercent, setDiscountPercent] = useState<number>(20);
  const [discountExecuting, setDiscountExecuting] = useState(false);
  const [discountResult, setDiscountResult] = useState<DeadStockDiscountResult | null>(null);

  const loadIntelligence = async () => {
    try {
      setLoading(true);
      const [recRes, forecastRes, chartsRes] = await Promise.all([
        api.recommendations.getAll(),
        api.forecast.getForecast(),
        api.recommendations.getIntelligenceCharts()
      ]);

      if (recRes.success) {
        setHealthScore(recRes.data.healthScore);
        setDeadStock(recRes.data.deadStock || []);
        setReorders(recRes.data.reorders || []);
        // Default select all dead stock items for quick discounting
        if (recRes.data.deadStock) {
          setSelectedDeadStockIds(recRes.data.deadStock.map(d => d.productId));
        }
      }
      if (forecastRes.success) {
        setForecasts(forecastRes.forecasts || []);
      }
      if (chartsRes.success) {
        setIntelligenceCharts(chartsRes.charts);
      }
    } catch (err) {
      console.error('Failed to load retail intelligence:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadIntelligence();
  }, []);

  const handleQuickRestockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickRestockItem) return;

    try {
      await api.inventory.adjust({
        productId: quickRestockItem.productId,
        type: 'RESTOCK',
        quantityChange: restockQty,
        reason: `Smart Reorder recommendation fulfillment (+${restockQty})`
      });

      setRestockSuccess(`Restocked ${restockQty} units of ${quickRestockItem.productName}!`);
      setTimeout(() => {
        setRestockSuccess(null);
        setQuickRestockItem(null);
        loadIntelligence();
      }, 1200);
    } catch (err: any) {
      alert(err.message || 'Restock failed');
    }
  };

  // Toggle selection for dead stock discount
  const toggleSelectDeadStock = (id: number) => {
    setSelectedDeadStockIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const selectAllDeadStock = () => {
    if (selectedDeadStockIds.length === deadStock.length) {
      setSelectedDeadStockIds([]);
    } else {
      setSelectedDeadStockIds(deadStock.map(d => d.productId));
    }
  };

  // Execute Dead Stock Discount
  const handleApplyDiscount = async () => {
    if (selectedDeadStockIds.length === 0) {
      alert('Please select at least one dead stock product to discount.');
      return;
    }

    try {
      setDiscountExecuting(true);
      const res = await api.recommendations.applyDeadStockDiscount({
        productIds: selectedDeadStockIds,
        discountPercent
      });

      if (res.success) {
        setDiscountResult(res.data);
        await loadIntelligence();
      }
    } catch (err: any) {
      alert(err.message || 'Failed to apply dead stock discount.');
    } finally {
      setDiscountExecuting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-6.5rem)]">
        <div className="flex items-center gap-3 text-slate-400">
          <div className="w-5 h-5 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-sm font-medium">Computing predictive analytics & health metrics...</span>
        </div>
      </div>
    );
  }

  const totalDeadCapital = deadStock.reduce((sum, d) => sum + d.capitalTiedUp, 0);

  // Calculate live before-and-after valuations for the modal preview
  const selectedDeadItems = deadStock.filter(d => selectedDeadStockIds.includes(d.productId));
  const currentSelectedValuation = selectedDeadItems.reduce((sum, d) => sum + (d.stock * d.sellingPrice), 0);
  const discountedSelectedValuation = selectedDeadItems.reduce((sum, d) => {
    const discountedPrice = Math.max(1, Math.round(d.sellingPrice * (1 - discountPercent / 100) * 100) / 100);
    return sum + (d.stock * discountedPrice);
  }, 0);
  const estimatedRecovery = discountedSelectedValuation;
  const valuationDiscountAmount = currentSelectedValuation - discountedSelectedValuation;

  return (
    <div className="space-y-6 pb-12 select-none">
      {/* Tab Navigation */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setActiveTab('health')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
            activeTab === 'health'
              ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
              : 'bg-slate-800 text-slate-300 hover:bg-slate-750 border border-slate-700/60'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Retail Health Score ({healthScore?.overallScore}/100)</span>
        </button>

        <button
          onClick={() => setActiveTab('reorders')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
            activeTab === 'reorders'
              ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
              : 'bg-slate-800 text-slate-300 hover:bg-slate-750 border border-slate-700/60'
          }`}
        >
          <RefreshCw className="w-4 h-4" />
          <span>Smart Reorders ({reorders.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('forecast')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
            activeTab === 'forecast'
              ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
              : 'bg-slate-800 text-slate-300 hover:bg-slate-750 border border-slate-700/60'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          <span>7-Day Demand Forecast</span>
        </button>

        <button
          onClick={() => setActiveTab('deadstock')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
            activeTab === 'deadstock'
              ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
              : 'bg-slate-800 text-slate-300 hover:bg-slate-750 border border-slate-700/60'
          }`}
        >
          <AlertOctagon className="w-4 h-4 text-amber-400" />
          <span>Dead Stock ({deadStock.length})</span>
        </button>
      </div>

      {/* 1. HEALTH SCORE & INTELLIGENCE PILLARS TAB */}
      {activeTab === 'health' && healthScore && (
        <div className="space-y-6">
          {/* Main Health Card */}
          <Card className="bg-gradient-to-br from-slate-900 via-slate-850 to-slate-900 border-slate-700/80 p-8">
            <div className="flex flex-col md:flex-row items-center justify-between gap-8">
              <div className="flex items-center gap-6">
                <div className="relative w-28 h-28 rounded-3xl bg-slate-950 border-2 border-emerald-500/40 flex flex-col items-center justify-center shadow-xl shadow-emerald-500/15">
                  <span className="text-4xl font-black text-emerald-400 tracking-tight">
                    {healthScore.overallScore}
                  </span>
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                    Score / 100
                  </span>
                  <div className="absolute -top-2 -right-2 px-2.5 py-0.5 rounded-full bg-emerald-500 text-slate-950 font-black text-xs shadow-md">
                    Grade {healthScore.grade}
                  </div>
                </div>

                <div>
                  <h2 className="text-xl font-bold text-white tracking-tight">
                    Store Health Assessment
                  </h2>
                  <p className="text-xs text-slate-300 max-w-xl mt-1 leading-relaxed">
                    {healthScore.summary}
                  </p>
                </div>
              </div>

              {/* Actionable recommendations bullets */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 w-full md:w-96 text-xs space-y-2">
                <p className="font-semibold text-slate-200 uppercase tracking-wider text-[10px] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                  Key Action Items:
                </p>
                <ul className="space-y-1.5 text-slate-300">
                  {healthScore.recommendations.map((rec, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1.5 shrink-0" />
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* 4 Pillars Breakdown Grid with Dedicated Chart Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-8 pt-8 border-t border-slate-800">
              {/* 1. Sales Velocity Pillar */}
              <div className="bg-slate-950/50 border border-slate-800/80 rounded-xl p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-slate-400">Sales Velocity (30%)</span>
                    <span className="text-xs font-bold text-emerald-400">
                      {healthScore.components.salesPerformance.score}/{healthScore.components.salesPerformance.maxScore}
                    </span>
                  </div>
                  <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden mb-3">
                    <div
                      className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${(healthScore.components.salesPerformance.score / 30) * 100}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-300 leading-snug">
                    {healthScore.components.salesPerformance.feedback}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800/80">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setActiveMetricModal('velocity')}
                    className="w-full text-xs flex items-center justify-center gap-1.5 py-1.5 text-emerald-400 hover:text-emerald-300 border-emerald-500/30"
                  >
                    <BarChart3 className="w-3.5 h-3.5" />
                    <span>View Sales Velocity Chart</span>
                  </Button>
                </div>
              </div>

              {/* 2. Inventory Turn Pillar */}
              <div className="bg-slate-950/50 border border-slate-800/80 rounded-xl p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-slate-400">Inventory Turn (25%)</span>
                    <span className="text-xs font-bold text-blue-400">
                      {healthScore.components.inventoryHealth.score}/{healthScore.components.inventoryHealth.maxScore}
                    </span>
                  </div>
                  <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden mb-3">
                    <div
                      className="bg-blue-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${(healthScore.components.inventoryHealth.score / 25) * 100}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-300 leading-snug">
                    {healthScore.components.inventoryHealth.feedback}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800/80">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setActiveMetricModal('turns')}
                    className="w-full text-xs flex items-center justify-center gap-1.5 py-1.5 text-blue-400 hover:text-blue-300 border-blue-500/30"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>View Inventory Turns Chart</span>
                  </Button>
                </div>
              </div>

              {/* 3. Profitability / Gross Margin Pillar */}
              <div className="bg-slate-950/50 border border-slate-800/80 rounded-xl p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-slate-400">Gross Margin (25%)</span>
                    <span className="text-xs font-bold text-purple-400">
                      {healthScore.components.profitability.score}/{healthScore.components.profitability.maxScore}
                    </span>
                  </div>
                  <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden mb-3">
                    <div
                      className="bg-purple-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${(healthScore.components.profitability.score / 25) * 100}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-300 leading-snug">
                    {healthScore.components.profitability.feedback}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800/80">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setActiveMetricModal('margins')}
                    className="w-full text-xs flex items-center justify-center gap-1.5 py-1.5 text-purple-400 hover:text-purple-300 border-purple-500/30"
                  >
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>View Gross Margin Chart</span>
                  </Button>
                </div>
              </div>

              {/* 4. Stock Availability Pillar */}
              <div className="bg-slate-950/50 border border-slate-800/80 rounded-xl p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-slate-400">Availability (20%)</span>
                    <span className="text-xs font-bold text-amber-400">
                      {healthScore.components.stockAvailability.score}/{healthScore.components.stockAvailability.maxScore}
                    </span>
                  </div>
                  <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden mb-3">
                    <div
                      className="bg-amber-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${(healthScore.components.stockAvailability.score / 20) * 100}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-300 leading-snug">
                    {healthScore.components.stockAvailability.feedback}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800/80">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setActiveMetricModal('availability')}
                    className="w-full text-xs flex items-center justify-center gap-1.5 py-1.5 text-amber-400 hover:text-amber-300 border-amber-500/30"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>View Availability Chart</span>
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* 2. SMART REORDERS TAB */}
      {activeTab === 'reorders' && (
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-white tracking-tight">
                Predictive Reorder Recommendations ({reorders.length})
              </h3>
              <p className="text-xs text-slate-400">
                Rule: Forecasted 7-Day Demand &gt; Current Stock OR Stock ≤ Reorder Threshold
              </p>
            </div>
          </div>

          {reorders.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs">
              <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2 opacity-80" />
              All inventory levels are sufficient to fulfill projected customer demand!
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 uppercase text-[10px]">
                    <th className="pb-3 font-semibold">Priority</th>
                    <th className="pb-3 font-semibold">SKU</th>
                    <th className="pb-3 font-semibold">Product Name</th>
                    <th className="pb-3 font-semibold text-right">Stock</th>
                    <th className="pb-3 font-semibold text-right">Reorder Level</th>
                    <th className="pb-3 font-semibold text-right">7-Day Forecast</th>
                    <th className="pb-3 font-semibold text-right">Suggested Order</th>
                    <th className="pb-3 font-semibold text-right">Est. Cost</th>
                    <th className="pb-3 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {reorders.map((r) => (
                    <tr key={r.productId} className="hover:bg-slate-800/40">
                      <td className="py-3">
                        <Badge variant={r.urgency === 'HIGH' ? 'rose' : 'amber'} size="sm">
                          {r.urgency}
                        </Badge>
                      </td>
                      <td className="py-3 font-mono text-slate-400">{r.sku}</td>
                      <td className="py-3 font-medium text-slate-100 max-w-[200px] truncate">{r.productName}</td>
                      <td className="py-3 text-right font-bold text-rose-400">{r.currentStock}</td>
                      <td className="py-3 text-right text-slate-400">{r.reorderLevel}</td>
                      <td className="py-3 text-right font-semibold text-slate-200">{r.forecast7dDemand}</td>
                      <td className="py-3 text-right font-bold text-emerald-400">+{r.suggestedReorderQuantity}</td>
                      <td className="py-3 text-right font-semibold text-slate-200">₹{r.estimatedCost.toLocaleString()}</td>
                      <td className="py-3 text-right">
                        <Button
                          size="sm"
                          onClick={() => {
                            setQuickRestockItem(r);
                            setRestockQty(r.suggestedReorderQuantity);
                          }}
                          className="text-[11px] py-1 px-3"
                        >
                          Restock
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* 3. 7-DAY DEMAND FORECAST TAB */}
      {activeTab === 'forecast' && (
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-white tracking-tight">
                7-Day Machine Demand Forecasting
              </h3>
              <p className="text-xs text-slate-400">
                Moving average daily velocity and stockout risk projection
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 uppercase text-[10px]">
                  <th className="pb-3 font-semibold">SKU</th>
                  <th className="pb-3 font-semibold">Product</th>
                  <th className="pb-3 font-semibold">Category</th>
                  <th className="pb-3 font-semibold text-right">Current Stock</th>
                  <th className="pb-3 font-semibold text-right">Daily Velocity</th>
                  <th className="pb-3 font-semibold text-right">7-Day Demand</th>
                  <th className="pb-3 font-semibold text-right">Days to Stockout</th>
                  <th className="pb-3 font-semibold text-center">Stockout Risk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {forecasts.map((f) => (
                  <tr key={f.productId} className="hover:bg-slate-800/40">
                    <td className="py-3 font-mono text-slate-400">{f.sku}</td>
                    <td className="py-3 font-medium text-slate-100 max-w-[200px] truncate">{f.productName}</td>
                    <td className="py-3 text-slate-400">{f.category}</td>
                    <td className="py-3 text-right font-bold text-slate-200">{f.currentStock}</td>
                    <td className="py-3 text-right font-mono text-emerald-400">{f.dailyVelocity.toFixed(2)}/d</td>
                    <td className="py-3 text-right font-bold text-slate-100">{f.forecast7dDemand}</td>
                    <td className="py-3 text-right font-mono text-slate-300">
                      {f.daysToStockout === 999 ? '90+ d' : `${f.daysToStockout} d`}
                    </td>
                    <td className="py-3 text-center">
                      <Badge
                        variant={
                          f.stockoutRisk === 'CRITICAL'
                            ? 'rose'
                            : f.stockoutRisk === 'HIGH'
                            ? 'amber'
                            : f.stockoutRisk === 'MODERATE'
                            ? 'blue'
                            : 'emerald'
                        }
                        size="sm"
                      >
                        {f.stockoutRisk}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* 4. DEAD STOCK DETECTION TAB */}
      {activeTab === 'deadstock' && (
        <div className="space-y-4">
          {/* Dead stock summary KPI with prominent "Apply Discount" button */}
          <div className="bg-gradient-to-r from-amber-950/40 via-slate-900 to-slate-900 border border-amber-500/30 rounded-2xl p-6 flex flex-col md:flex-row items-center justify-between gap-6 shadow-lg">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-400 shrink-0">
                <AlertOctagon className="w-8 h-8" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-white">
                    Stagnant Inventory & Dead Stock Detection
                  </h3>
                  <Badge variant="amber">{deadStock.length} Inactive Items</Badge>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Products with zero checkout transactions in the past 30 days. Liquidate to unlock cash flow.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-6 w-full md:w-auto justify-end">
              <div className="text-right">
                <span className="text-[10px] text-slate-400 uppercase font-semibold tracking-wider block">Capital Locked Up</span>
                <span className="text-2xl font-black text-amber-400">₹{totalDeadCapital.toLocaleString()}</span>
              </div>

              {deadStock.length > 0 && (
                <Button
                  onClick={() => {
                    setDiscountResult(null);
                    setDiscountModalOpen(true);
                  }}
                  className="flex items-center gap-2 bg-gradient-to-r from-amber-500 to-emerald-500 hover:from-amber-600 hover:to-emerald-600 text-slate-950 font-bold px-4 py-2.5 shadow-lg shadow-amber-500/20"
                >
                  <Tag className="w-4 h-4" />
                  <span>Apply Discount to Dead Stock</span>
                </Button>
              )}
            </div>
          </div>

          <Card>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 uppercase text-[10px]">
                    <th className="pb-3 font-semibold">SKU</th>
                    <th className="pb-3 font-semibold">Product Name</th>
                    <th className="pb-3 font-semibold">Category</th>
                    <th className="pb-3 font-semibold text-right">Idle Stock</th>
                    <th className="pb-3 font-semibold text-right">Unit Cost</th>
                    <th className="pb-3 font-semibold text-right">Selling Price</th>
                    <th className="pb-3 font-semibold text-right">Capital Tied Up</th>
                    <th className="pb-3 font-semibold text-right">Days Inactive</th>
                    <th className="pb-3 font-semibold text-center">Recommended Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {deadStock.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-slate-400">
                        No dead stock detected! All products have active sales in the last 30 days.
                      </td>
                    </tr>
                  ) : (
                    deadStock.map((d) => (
                      <tr key={d.productId} className="hover:bg-slate-800/40">
                        <td className="py-3 font-mono text-slate-400">{d.sku}</td>
                        <td className="py-3 font-medium text-slate-100 max-w-[200px] truncate">
                          {d.productName}
                        </td>
                        <td className="py-3 text-slate-400">{d.category}</td>
                        <td className="py-3 text-right font-bold text-amber-400">{d.stock}</td>
                        <td className="py-3 text-right text-slate-400">₹{d.costPrice.toFixed(2)}</td>
                        <td className="py-3 text-right font-semibold text-slate-200">₹{d.sellingPrice.toFixed(2)}</td>
                        <td className="py-3 text-right font-bold text-slate-200">
                          ₹{d.capitalTiedUp.toLocaleString()}
                        </td>
                        <td className="py-3 text-right font-mono text-rose-400 font-semibold">
                          {d.daysSinceLastSale} days
                        </td>
                        <td className="py-3 text-center">
                          <button
                            onClick={() => {
                              setSelectedDeadStockIds([d.productId]);
                              setDiscountPercent(d.recommendedDiscountPercent);
                              setDiscountResult(null);
                              setDiscountModalOpen(true);
                            }}
                            className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 border border-amber-500/30 transition-all inline-flex items-center gap-1"
                          >
                            <Tag className="w-3 h-3" />
                            Apply {d.recommendedDiscountPercent}% Off
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* ========================================================================= */}
      {/* RETAIL INTELLIGENCE HUB METRIC DETAILED CHART MODALS */}
      {/* ========================================================================= */}

      {/* 1. SALES VELOCITY MODAL */}
      <Modal
        isOpen={activeMetricModal === 'velocity'}
        onClose={() => setActiveMetricModal(null)}
        title="Sales Velocity Deep-Dive Analysis"
        maxWidth="lg"
      >
        {intelligenceCharts && (
          <div className="space-y-6">
            <p className="text-xs text-slate-300">
              Measures how rapidly inventory converts to revenue over time, fastest moving products, and department turnover pace.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Chart 1: Sales Velocity Trend */}
              <ChartExportWrapper
                title="Sales Velocity Trend"
                subtitle="Daily units sold (Last 30 days)"
                data={intelligenceCharts.salesVelocity.trend}
                heightClass="h-52"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={intelligenceCharts.salesVelocity.trend} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="date" stroke="#94a3b8" fontSize={9} tickLine={false} tickFormatter={(d) => d.slice(5)} />
                    <YAxis stroke="#94a3b8" fontSize={9} tickLine={false} />
                    <Tooltip contentStyle={customTooltipStyle} formatter={(v: any) => [`${v} units/day`, 'Velocity']} />
                    <Area type="monotone" dataKey="units" stroke="#10b981" fill="#10b981" fillOpacity={0.3} />
                  </AreaChart>
                </ResponsiveContainer>
              </ChartExportWrapper>

              {/* Chart 2: Fastest-Selling Products */}
              <ChartExportWrapper
                title="Fastest-Selling Products"
                subtitle="Ranked by 30-day velocity"
                data={intelligenceCharts.salesVelocity.fastestProducts}
                heightClass="h-52"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={intelligenceCharts.salesVelocity.fastestProducts.slice(0, 6)} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={8} tickLine={false} tickFormatter={(n) => n.slice(0, 8) + '..'} />
                    <YAxis stroke="#94a3b8" fontSize={9} tickLine={false} />
                    <Tooltip contentStyle={customTooltipStyle} formatter={(v: any) => [`${v} units/day`, 'Velocity']} />
                    <Bar dataKey="daily_velocity" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartExportWrapper>
            </div>

            {/* Chart 3: Category Velocity Comparison */}
            <ChartExportWrapper
              title="Sales Velocity Comparison by Category"
              subtitle="Daily checkout volume per retail category"
              data={intelligenceCharts.salesVelocity.categoryVelocity}
              heightClass="h-52"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={intelligenceCharts.salesVelocity.categoryVelocity} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="category" stroke="#94a3b8" fontSize={9} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={9} tickLine={false} />
                  <Tooltip contentStyle={customTooltipStyle} formatter={(v: any) => [`${v} units/day`, 'Average Velocity']} />
                  <Bar dataKey="daily_velocity" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartExportWrapper>
          </div>
        )}
      </Modal>

      {/* 2. INVENTORY TURNS MODAL */}
      <Modal
        isOpen={activeMetricModal === 'turns'}
        onClose={() => setActiveMetricModal(null)}
        title="Inventory Turnover Ratio & Turn Analysis"
        maxWidth="lg"
      >
        {intelligenceCharts && (
          <div className="space-y-6">
            {/* Turnover summary card */}
            <div className="p-4 bg-slate-950 border border-blue-500/30 rounded-xl flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-400 uppercase font-semibold">Store-Wide Annualized Turnover Ratio</span>
                <div className="text-2xl font-black text-blue-400 mt-0.5">
                  {intelligenceCharts.inventoryTurns.overallTurnoverRatio}x / year
                </div>
                <p className="text-[11px] text-slate-300 mt-1">Healthy retail benchmark is between 4x and 8x annual turnover.</p>
              </div>
              <Badge variant="blue">Optimal Cash Conversion</Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Category turnover analysis */}
              <ChartExportWrapper
                title="Category Turnover Analysis"
                subtitle="Annualized turnover turns by department"
                data={intelligenceCharts.inventoryTurns.categoryTurns}
                heightClass="h-56"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={intelligenceCharts.inventoryTurns.categoryTurns} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="category" stroke="#94a3b8" fontSize={9} tickLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={9} tickLine={false} />
                    <Tooltip contentStyle={customTooltipStyle} formatter={(v: any) => [`${v}x turns/yr`, 'Turnover']} />
                    <Bar dataKey="turnoverRatio" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartExportWrapper>

              {/* Product-wise turnover comparison */}
              <ChartExportWrapper
                title="Product-Wise Turnover Comparison"
                subtitle="Top SKUs ranked by annual inventory cycle"
                data={intelligenceCharts.inventoryTurns.productTurns}
                heightClass="h-56"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={intelligenceCharts.inventoryTurns.productTurns.slice(0, 6)} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={8} tickLine={false} tickFormatter={(n) => n.slice(0, 8) + '..'} />
                    <YAxis stroke="#94a3b8" fontSize={9} tickLine={false} />
                    <Tooltip contentStyle={customTooltipStyle} formatter={(v: any) => [`${v}x turns`, 'Product Turn']} />
                    <Bar dataKey="turnover_ratio" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartExportWrapper>
            </div>
          </div>
        )}
      </Modal>

      {/* 3. GROSS MARGINS MODAL */}
      <Modal
        isOpen={activeMetricModal === 'margins'}
        onClose={() => setActiveMetricModal(null)}
        title="Gross Margins & Profitability Trends"
        maxWidth="lg"
      >
        {intelligenceCharts && (
          <div className="space-y-6">
            <p className="text-xs text-slate-300">
              Evaluates gross profit margins by individual product, departmental margin performance, and financial margin stability over time.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Gross Margin by Product */}
              <ChartExportWrapper
                title="Gross Margin by Product"
                subtitle="Top margin % products"
                data={intelligenceCharts.grossMargins.byProduct}
                heightClass="h-56"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={intelligenceCharts.grossMargins.byProduct.slice(0, 6)} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={8} tickLine={false} tickFormatter={(n) => n.slice(0, 8) + '..'} />
                    <YAxis stroke="#94a3b8" fontSize={9} tickLine={false} tickFormatter={(v) => `${v}%`} />
                    <Tooltip contentStyle={customTooltipStyle} formatter={(v: any) => [`${v}%`, 'Gross Margin']} />
                    <Bar dataKey="margin_percent" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartExportWrapper>

              {/* Gross Margin by Category */}
              <ChartExportWrapper
                title="Gross Margin by Category"
                subtitle="Departmental profit margins"
                data={intelligenceCharts.grossMargins.byCategory}
                heightClass="h-56"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={intelligenceCharts.grossMargins.byCategory} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="category" stroke="#94a3b8" fontSize={9} tickLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={9} tickLine={false} tickFormatter={(v) => `${v}%`} />
                    <Tooltip contentStyle={customTooltipStyle} formatter={(v: any) => [`${v}%`, 'Category Margin']} />
                    <Bar dataKey="margin_percent" fill="#ec4899" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartExportWrapper>
            </div>

            {/* Margin Trend Over Time */}
            <ChartExportWrapper
              title="Gross Margin Trend Over Time"
              subtitle="Daily gross profit % (Last 14 days)"
              data={intelligenceCharts.grossMargins.trend}
              heightClass="h-52"
            >
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={intelligenceCharts.grossMargins.trend} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={9} tickLine={false} tickFormatter={(d) => d.slice(5)} />
                  <YAxis stroke="#94a3b8" fontSize={9} tickLine={false} domain={[0, 60]} tickFormatter={(v) => `${v}%`} />
                  <Tooltip contentStyle={customTooltipStyle} formatter={(v: any) => [`${v}%`, 'Gross Margin']} />
                  <Line type="monotone" dataKey="marginPercent" stroke="#10b981" strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </ChartExportWrapper>
          </div>
        )}
      </Modal>

      {/* 4. AVAILABILITY MODAL */}
      <Modal
        isOpen={activeMetricModal === 'availability'}
        onClose={() => setActiveMetricModal(null)}
        title="Stock Availability & Fulfillment Analysis"
        maxWidth="lg"
      >
        {intelligenceCharts && (
          <div className="space-y-6">
            {/* Availability KPI Card */}
            <div className="p-4 bg-slate-950 border border-emerald-500/30 rounded-xl flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-400 uppercase font-semibold">Store-Wide Stock Availability</span>
                <div className="text-2xl font-black text-emerald-400 mt-0.5">
                  {intelligenceCharts.availability.availabilityPercentage}%
                </div>
                <p className="text-[11px] text-slate-300 mt-1">
                  {intelligenceCharts.availability.healthyCount} optimal items, {intelligenceCharts.availability.lowCount} low stock, {intelligenceCharts.availability.outOfStockCount} out of stock.
                </p>
              </div>
              <Badge variant={intelligenceCharts.availability.availabilityPercentage >= 80 ? 'emerald' : 'amber'}>
                {intelligenceCharts.availability.availabilityPercentage >= 80 ? 'High Fulfillment' : 'Stock Attention Needed'}
              </Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Out of Stock Analysis */}
              <ChartExportWrapper
                title="Out-of-Stock Potential Lost Revenue"
                subtitle="Estimated lost revenue on zero-stock items"
                data={intelligenceCharts.availability.outOfStockItems}
                heightClass="h-56"
              >
                {intelligenceCharts.availability.outOfStockItems.length === 0 ? (
                  <div className="text-center text-xs text-slate-400 py-12">
                    <CheckCircle2 className="w-6 h-6 text-emerald-400 mx-auto mb-1" />
                    Zero products currently out of stock!
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={intelligenceCharts.availability.outOfStockItems} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="name" stroke="#94a3b8" fontSize={8} tickLine={false} tickFormatter={(n) => n.slice(0, 8) + '..'} />
                      <YAxis stroke="#94a3b8" fontSize={9} tickLine={false} />
                      <Tooltip contentStyle={customTooltipStyle} formatter={(v: any) => [`₹${Number(v).toLocaleString()}`, 'Estimated Lost Revenue']} />
                      <Bar dataKey="estimatedLostRevenue" fill="#ef4444" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </ChartExportWrapper>

              {/* Low-Stock Visualization */}
              <ChartExportWrapper
                title="Low-Stock Inventory Deficit"
                subtitle="Units required to fulfill reorder safety buffer"
                data={intelligenceCharts.availability.lowStockItems}
                heightClass="h-56"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={intelligenceCharts.availability.lowStockItems} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={8} tickLine={false} tickFormatter={(n) => n.slice(0, 8) + '..'} />
                    <YAxis stroke="#94a3b8" fontSize={9} tickLine={false} />
                    <Tooltip contentStyle={customTooltipStyle} />
                    <Bar dataKey="stock" fill="#f59e0b" name="Current Stock" />
                    <Bar dataKey="reorderLevel" fill="#64748b" name="Reorder Level" />
                  </BarChart>
                </ResponsiveContainer>
              </ChartExportWrapper>
            </div>
          </div>
        )}
      </Modal>

      {/* ========================================================================= */}
      {/* INTELLIGENCE ACTION: APPLY DISCOUNT TO DEAD STOCK MODAL */}
      {/* ========================================================================= */}
      <Modal
        isOpen={discountModalOpen}
        onClose={() => setDiscountModalOpen(false)}
        title="Apply Discount & Clear Dead Stock"
        maxWidth="lg"
      >
        <div className="space-y-5">
          {discountResult ? (
            /* Success View */
            <div className="space-y-4 py-3">
              <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-center">
                <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-2" />
                <h4 className="text-base font-bold text-white">Discounts Applied Successfully!</h4>
                <p className="text-xs text-slate-300 mt-1">
                  Adjusted selling prices on {discountResult.updatedCount} stagnant items to stimulate rapid customer liquidation.
                </p>
              </div>

              {/* Valuation Before & After Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block text-[10px] uppercase">Old Valuation</span>
                  <span className="font-bold text-slate-200 text-sm">₹{discountResult.oldValuation.toLocaleString()}</span>
                </div>
                <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block text-[10px] uppercase">Recovery Yield</span>
                  <span className="font-bold text-emerald-400 text-sm">₹{discountResult.estimatedRecoveryValue.toLocaleString()}</span>
                </div>
                <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block text-[10px] uppercase">Capital Unlocked</span>
                  <span className="font-bold text-blue-400 text-sm">₹{discountResult.capitalTiedUp.toLocaleString()}</span>
                </div>
                <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block text-[10px] uppercase">Discount Given</span>
                  <span className="font-bold text-amber-400 text-sm">₹{discountResult.discountAmount.toLocaleString()}</span>
                </div>
              </div>

              <div className="max-h-48 overflow-y-auto border border-slate-800 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900 border-b border-slate-800 text-slate-400 uppercase text-[10px]">
                    <tr>
                      <th className="p-2.5">Product</th>
                      <th className="p-2.5 text-right">Units</th>
                      <th className="p-2.5 text-right">Old Price</th>
                      <th className="p-2.5 text-right">New Price</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {discountResult.updatedProducts.map(p => (
                      <tr key={p.id} className="text-slate-200">
                        <td className="p-2.5 font-medium">{p.name}</td>
                        <td className="p-2.5 text-right">{p.stock}</td>
                        <td className="p-2.5 text-right line-through text-slate-400">₹{p.oldPrice.toFixed(2)}</td>
                        <td className="p-2.5 text-right font-bold text-emerald-400">₹{p.newPrice.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end pt-2">
                <Button onClick={() => setDiscountModalOpen(false)}>
                  Done & Return
                </Button>
              </div>
            </div>
          ) : (
            /* Form View */
            <>
              <div>
                <p className="text-xs text-slate-300">
                  Automatically lower catalogue selling prices on dead stock to accelerate turnover, recover locked cash, and make shelf space for high-velocity SKUs.
                </p>
              </div>

              {/* Discount Percentage Selector */}
              <div className="p-4 bg-slate-950/70 border border-slate-800 rounded-xl space-y-3">
                <label className="text-xs font-semibold text-white block">
                  Select Clearance Discount Percentage:
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {[10, 15, 20, 25, 30, 40, 50].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setDiscountPercent(pct)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        discountPercent === pct
                          ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                          : 'bg-slate-800 text-slate-300 hover:text-white border border-slate-700/60'
                      }`}
                    >
                      {pct}% Off
                    </button>
                  ))}
                  <div className="flex items-center gap-1.5 ml-auto">
                    <span className="text-xs text-slate-400">Custom:</span>
                    <input
                      type="number"
                      min="1"
                      max="90"
                      value={discountPercent}
                      onChange={(e) => setDiscountPercent(Math.min(90, Math.max(1, parseInt(e.target.value, 10) || 1)))}
                      className="w-16 bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white font-bold text-center focus:outline-none focus:border-amber-500"
                    />
                    <span className="text-xs text-slate-400">%</span>
                  </div>
                </div>
              </div>

              {/* Before & After Real-Time Valuation Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block text-[10px] uppercase font-semibold">Current Valuation</span>
                  <span className="font-bold text-slate-200 text-sm">₹{currentSelectedValuation.toLocaleString()}</span>
                </div>
                <div className="p-3 bg-slate-950/60 rounded-xl border border-emerald-500/30">
                  <span className="text-slate-400 block text-[10px] uppercase font-semibold">Projected Recovery</span>
                  <span className="font-bold text-emerald-400 text-sm">₹{estimatedRecovery.toLocaleString()}</span>
                </div>
                <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block text-[10px] uppercase font-semibold">Discount Concession</span>
                  <span className="font-bold text-amber-400 text-sm">₹{valuationDiscountAmount.toLocaleString()}</span>
                </div>
                <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block text-[10px] uppercase font-semibold">Items Selected</span>
                  <span className="font-bold text-white text-sm">{selectedDeadStockIds.length} of {deadStock.length}</span>
                </div>
              </div>

              {/* Product Checklist Table */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Select dead stock products to include in this promotion:</span>
                  <button
                    type="button"
                    onClick={selectAllDeadStock}
                    className="text-emerald-400 hover:underline font-semibold"
                  >
                    {selectedDeadStockIds.length === deadStock.length ? 'Deselect All' : 'Select All'}
                  </button>
                </div>

                <div className="max-h-56 overflow-y-auto border border-slate-800 rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-slate-900 border-b border-slate-800 text-slate-400 uppercase text-[10px]">
                      <tr>
                        <th className="p-2.5 w-8 text-center">
                          <input
                            type="checkbox"
                            checked={selectedDeadStockIds.length === deadStock.length && deadStock.length > 0}
                            onChange={selectAllDeadStock}
                            className="rounded border-slate-700 text-emerald-500 cursor-pointer"
                          />
                        </th>
                        <th className="p-2.5">Product Name</th>
                        <th className="p-2.5 text-right">Idle Stock</th>
                        <th className="p-2.5 text-right">Current Price</th>
                        <th className="p-2.5 text-right font-bold text-emerald-400">Discounted Price</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {deadStock.map((d) => {
                        const isChecked = selectedDeadStockIds.includes(d.productId);
                        const discountedPrice = Math.max(1, Math.round(d.sellingPrice * (1 - discountPercent / 100) * 100) / 100);
                        return (
                          <tr
                            key={d.productId}
                            onClick={() => toggleSelectDeadStock(d.productId)}
                            className={`cursor-pointer transition-colors ${
                              isChecked ? 'bg-emerald-950/20' : 'hover:bg-slate-800/40'
                            }`}
                          >
                            <td className="p-2.5 text-center">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => {}}
                                className="rounded border-slate-700 text-emerald-500 cursor-pointer"
                              />
                            </td>
                            <td className="p-2.5 font-medium text-slate-100 max-w-[180px] truncate">{d.productName}</td>
                            <td className="p-2.5 text-right text-slate-300">{d.stock}</td>
                            <td className="p-2.5 text-right text-slate-400">₹{d.sellingPrice.toFixed(2)}</td>
                            <td className="p-2.5 text-right font-bold text-emerald-400">
                              ₹{discountedPrice.toFixed(2)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                <Button variant="outline" onClick={() => setDiscountModalOpen(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={handleApplyDiscount}
                  disabled={discountExecuting || selectedDeadStockIds.length === 0}
                  className="flex items-center gap-2 bg-gradient-to-r from-amber-500 to-emerald-500 text-slate-950 font-bold"
                >
                  <Tag className="w-4 h-4" />
                  <span>{discountExecuting ? 'Updating Prices...' : `Apply ${discountPercent}% Discount Now`}</span>
                </Button>
              </div>
            </>
          )}
        </div>
      </Modal>

      {/* Quick Restock Modal */}
      <Modal
        isOpen={!!quickRestockItem}
        onClose={() => setQuickRestockItem(null)}
        title="Execute Smart Restock Order"
        maxWidth="sm"
      >
        {quickRestockItem && (
          <form onSubmit={handleQuickRestockSubmit} className="space-y-4">
            {restockSuccess && (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-400 text-xs font-semibold text-center">
                {restockSuccess}
              </div>
            )}

            <div>
              <p className="text-xs text-slate-400">Product:</p>
              <h4 className="text-sm font-bold text-white">{quickRestockItem.productName}</h4>
              <p className="text-xs text-slate-400 mt-1">Current Stock: <strong className="text-rose-400">{quickRestockItem.currentStock}</strong></p>
            </div>

            <div className="p-3 bg-slate-950/60 rounded-xl text-xs space-y-1">
              <div className="flex justify-between text-slate-400">
                <span>Forecasted 7-Day Demand:</span>
                <span className="font-semibold text-slate-200">{quickRestockItem.forecast7dDemand} units</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Recommended Restock:</span>
                <span className="font-bold text-emerald-400">+{quickRestockItem.suggestedReorderQuantity} units</span>
              </div>
            </div>

            <Input
              label="Order Quantity *"
              type="number"
              min="1"
              value={restockQty}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setRestockQty(parseInt(e.target.value, 10) || 1)}
              required
            />

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => setQuickRestockItem(null)}>
                Cancel
              </Button>
              <Button type="submit">
                Confirm Inward Restock
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
