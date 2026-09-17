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
  Layers
} from 'lucide-react';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import { Input } from '../components/common/Input';
import { api } from '../services/api';
import {
  ForecastItem,
  DeadStockItem,
  ReorderRecommendation,
  RetailHealthScoreResult
} from '../types';

export const RecommendationsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'health' | 'reorders' | 'forecast' | 'deadstock'>('health');
  const [healthScore, setHealthScore] = useState<RetailHealthScoreResult | null>(null);
  const [forecasts, setForecasts] = useState<ForecastItem[]>([]);
  const [deadStock, setDeadStock] = useState<DeadStockItem[]>([]);
  const [reorders, setReorders] = useState<ReorderRecommendation[]>([]);
  const [loading, setLoading] = useState(true);

  // Quick Restock action modal
  const [quickRestockItem, setQuickRestockItem] = useState<ReorderRecommendation | null>(null);
  const [restockQty, setRestockQty] = useState<number>(10);
  const [restockSuccess, setRestockSuccess] = useState<string | null>(null);

  const loadIntelligence = async () => {
    try {
      setLoading(true);
      const [recRes, forecastRes] = await Promise.all([
        api.recommendations.getAll(),
        api.forecast.getForecast()
      ]);

      if (recRes.success) {
        setHealthScore(recRes.data.healthScore);
        setDeadStock(recRes.data.deadStock || []);
        setReorders(recRes.data.reorders || []);
      }
      if (forecastRes.success) {
        setForecasts(forecastRes.forecasts || []);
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

      {/* 1. HEALTH SCORE TAB */}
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

            {/* 4 Pillars Breakdown Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-8 pt-8 border-t border-slate-800">
              {/* Sales Performance */}
              <div className="bg-slate-950/50 border border-slate-800/80 rounded-xl p-4">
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

              {/* Inventory Health */}
              <div className="bg-slate-950/50 border border-slate-800/80 rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-400">Inventory Turn (25%)</span>
                  <span className="text-xs font-bold text-emerald-400">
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

              {/* Profitability */}
              <div className="bg-slate-950/50 border border-slate-800/80 rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-400">Gross Margin (25%)</span>
                  <span className="text-xs font-bold text-emerald-400">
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

              {/* Stock Availability */}
              <div className="bg-slate-950/50 border border-slate-800/80 rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-400">Availability (20%)</span>
                  <span className="text-xs font-bold text-emerald-400">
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
                          {r.urgency === 'HIGH' ? 'Urgent' : 'Medium'}
                        </Badge>
                      </td>
                      <td className="py-3 font-mono text-slate-400">{r.sku}</td>
                      <td className="py-3 font-semibold text-slate-100 max-w-[190px] truncate">
                        {r.productName}
                      </td>
                      <td className="py-3 text-right font-bold text-rose-400">{r.currentStock}</td>
                      <td className="py-3 text-right text-slate-400">{r.reorderLevel}</td>
                      <td className="py-3 text-right font-semibold text-emerald-400">
                        {r.forecast7dDemand} units
                      </td>
                      <td className="py-3 text-right font-black text-slate-100">
                        +{r.suggestedReorderQuantity}
                      </td>
                      <td className="py-3 text-right text-slate-300">
                        ₹{r.estimatedCost.toLocaleString()}
                      </td>
                      <td className="py-3 text-right">
                        <Button
                          size="sm"
                          onClick={() => {
                            setQuickRestockItem(r);
                            setRestockQty(r.suggestedReorderQuantity);
                          }}
                          className="text-xs py-1"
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
                7-Day Moving Average Demand Forecast ({forecasts.length})
              </h3>
              <p className="text-xs text-slate-400">
                Mathematical algorithm: Daily Velocity = (Units sold last 7 days / 7). Forecast = Velocity × Horizon
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 uppercase text-[10px]">
                  <th className="pb-3 font-semibold">SKU</th>
                  <th className="pb-3 font-semibold">Product Name</th>
                  <th className="pb-3 font-semibold text-right">Stock</th>
                  <th className="pb-3 font-semibold text-right">Sold Last 7d</th>
                  <th className="pb-3 font-semibold text-right">Daily Velocity</th>
                  <th className="pb-3 font-semibold text-right">7-Day Demand</th>
                  <th className="pb-3 font-semibold text-right">14-Day Demand</th>
                  <th className="pb-3 font-semibold text-right">Days to Stockout</th>
                  <th className="pb-3 font-semibold text-center">Risk Horizon</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {forecasts.map((f) => {
                  const riskColors = {
                    CRITICAL: 'rose',
                    HIGH: 'rose',
                    MODERATE: 'amber',
                    LOW: 'blue',
                    ADEQUATE: 'emerald'
                  };

                  return (
                    <tr key={f.productId} className="hover:bg-slate-800/40">
                      <td className="py-3 font-mono text-slate-400">{f.sku}</td>
                      <td className="py-3 font-medium text-slate-200 max-w-[190px] truncate">
                        {f.productName}
                      </td>
                      <td className="py-3 text-right font-bold text-slate-100">{f.currentStock}</td>
                      <td className="py-3 text-right font-semibold text-slate-300">{f.salesLast7Days}</td>
                      <td className="py-3 text-right text-emerald-400 font-semibold">{f.dailyVelocity}/day</td>
                      <td className="py-3 text-right font-bold text-slate-100">{f.forecast7dDemand}</td>
                      <td className="py-3 text-right text-slate-400">{f.forecast14dDemand}</td>
                      <td className="py-3 text-right font-mono font-bold">
                        {f.daysToStockout === -1 ? '∞' : `${f.daysToStockout} days`}
                      </td>
                      <td className="py-3 text-center">
                        <Badge variant={riskColors[f.stockoutRisk] as any} size="sm">
                          {f.stockoutRisk}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* 4. DEAD STOCK DETECTION TAB */}
      {activeTab === 'deadstock' && (
        <div className="space-y-4">
          {/* Dead stock summary KPI */}
          <div className="bg-slate-900 border border-amber-500/30 rounded-2xl p-6 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-400">
                <AlertOctagon className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">
                  Stagnant Inventory & Dead Stock Detection
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Products with zero checkout transactions in the past 30 days.
                </p>
              </div>
            </div>

            <div className="text-right">
              <span className="text-xs text-slate-400 uppercase tracking-wider block">Capital Locked Up</span>
              <span className="text-2xl font-black text-amber-400">₹{totalDeadCapital.toLocaleString()}</span>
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
                    <th className="pb-3 font-semibold text-right">Capital Tied Up</th>
                    <th className="pb-3 font-semibold text-right">Days Inactive</th>
                    <th className="pb-3 font-semibold text-center">Recommended Clearance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {deadStock.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-400">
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
                        <td className="py-3 text-right font-bold text-slate-200">
                          ₹{d.capitalTiedUp.toLocaleString()}
                        </td>
                        <td className="py-3 text-right font-mono text-rose-400 font-semibold">
                          {d.daysSinceLastSale} days
                        </td>
                        <td className="py-3 text-center">
                          <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                            Apply {d.recommendedDiscountPercent}% Discount
                          </span>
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
