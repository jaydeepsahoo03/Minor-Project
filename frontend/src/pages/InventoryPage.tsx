import React, { useEffect, useState } from 'react';
import {
  Boxes,
  PlusCircle,
  History,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  RefreshCw,
  Search,
  X
} from 'lucide-react';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import { Input } from '../components/common/Input';
import { api } from '../services/api';
import { Product, InventoryTransaction } from '../types';
import { useAuthStore } from '../store/useAuthStore';

export const InventoryPage: React.FC = () => {
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'stocks' | 'transactions'>('stocks');
  const [products, setProducts] = useState<Product[]>([]);
  const [transactions, setTransactions] = useState<InventoryTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter state
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');

  // Adjustment Modal
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [adjustForm, setAdjustForm] = useState({
    productId: 0,
    type: 'RESTOCK',
    quantityChange: 10,
    reason: 'Routine stock replenishment'
  });
  const [adjustError, setAdjustError] = useState<string | null>(null);

  useEffect(() => {
    if (adjustError) {
      const timer = setTimeout(() => setAdjustError(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [adjustError]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [prodRes, txRes] = await Promise.all([
        api.products.getAll({ search }),
        api.inventory.getTransactions({ type: typeFilter !== 'ALL' ? typeFilter : undefined, limit: 100 })
      ]);
      if (prodRes.success) setProducts(prodRes.products);
      if (txRes.success) setTransactions(txRes.transactions);
    } catch (err) {
      console.error('Failed to load inventory data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(loadData, 200);
    return () => clearTimeout(timer);
  }, [search, typeFilter]);

  const handleOpenAdjust = (product?: Product) => {
    const target = product || products[0];
    if (!target) return;
    setSelectedProduct(target);
    setAdjustForm({
      productId: target.id,
      type: 'RESTOCK',
      quantityChange: 10,
      reason: 'Supplier shipment received'
    });
    setAdjustError(null);
    setIsAdjustModalOpen(true);
  };

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdjustError(null);
    try {
      await api.inventory.adjust({
        productId: adjustForm.productId,
        type: adjustForm.type,
        quantityChange: adjustForm.quantityChange,
        reason: adjustForm.reason
      });
      setIsAdjustModalOpen(false);
      loadData();
    } catch (err: any) {
      setAdjustError(err.message || 'Failed to adjust stock');
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header with Navigation Tabs & Action */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        {/* Tab Buttons */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-800/80 border border-slate-700/80 rounded-xl">
          <button
            onClick={() => setActiveTab('stocks')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'stocks'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Boxes className="w-4 h-4" />
            <span>Stock Status</span>
          </button>
          <button
            onClick={() => setActiveTab('transactions')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'transactions'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <History className="w-4 h-4" />
            <span>Audit Trail & Logs</span>
          </button>
        </div>

        {/* Adjust Stock Button (Admin / Manager) */}
        {user?.role !== 'cashier' && (
          <Button
            onClick={() => handleOpenAdjust()}
            className="w-full sm:w-auto flex items-center gap-1.5 font-semibold"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Manual Stock Adjustment</span>
          </Button>
        )}
      </div>

      {activeTab === 'stocks' ? (
        /* Stocks Overview Tab */
        <Card>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-4">
            <div>
              <h3 className="text-sm font-bold text-white tracking-tight">
                Live Inventory Levels ({products.length})
              </h3>
              <p className="text-xs text-slate-400">Current available stock and reorder thresholds</p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Filter stock..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700/80 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 uppercase text-[10px]">
                  <th className="pb-3 font-semibold">SKU</th>
                  <th className="pb-3 font-semibold">Product</th>
                  <th className="pb-3 font-semibold">Category</th>
                  <th className="pb-3 font-semibold text-right">Stock</th>
                  <th className="pb-3 font-semibold text-right">Reorder Level</th>
                  <th className="pb-3 font-semibold text-center">Status</th>
                  {user?.role !== 'cashier' && (
                    <th className="pb-3 font-semibold text-right">Quick Action</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {products.map((p) => {
                  const isLow = p.stock <= p.reorder_level && p.stock > 0;
                  const isOut = p.stock === 0;

                  return (
                    <tr key={p.id} className="hover:bg-slate-800/40">
                      <td className="py-3 font-mono text-slate-400">{p.sku}</td>
                      <td className="py-3 font-medium text-slate-100 max-w-[200px] truncate">
                        {p.name}
                      </td>
                      <td className="py-3 text-slate-400">{p.category}</td>
                      <td className="py-3 text-right font-bold text-slate-100">
                        {p.stock} <span className="text-[10px] text-slate-400 font-normal">{p.unit}</span>
                      </td>
                      <td className="py-3 text-right text-slate-400">{p.reorder_level}</td>
                      <td className="py-3 text-center">
                        {isOut ? (
                          <Badge variant="rose" size="sm">Out of Stock</Badge>
                        ) : isLow ? (
                          <Badge variant="amber" size="sm">Low Stock</Badge>
                        ) : (
                          <Badge variant="emerald" size="sm">In Stock</Badge>
                        )}
                      </td>
                      {user?.role !== 'cashier' && (
                        <td className="py-3 text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleOpenAdjust(p)}
                            className="text-xs py-1"
                          >
                            Adjust
                          </Button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        /* Inventory Transactions Audit Tab */
        <Card>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-4">
            <div>
              <h3 className="text-sm font-bold text-white tracking-tight">
                Inventory Audit Trail ({transactions.length})
              </h3>
              <p className="text-xs text-slate-400">Chronological stock movements from billing, restocks, and damages</p>
            </div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="bg-slate-900 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
            >
              <option value="ALL">All Transaction Types</option>
              <option value="SALE">SALE</option>
              <option value="RESTOCK">RESTOCK</option>
              <option value="DAMAGE">DAMAGE</option>
              <option value="ADJUSTMENT">ADJUSTMENT</option>
              <option value="RETURN">RETURN</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 uppercase text-[10px]">
                  <th className="pb-3 font-semibold">Timestamp</th>
                  <th className="pb-3 font-semibold">Type</th>
                  <th className="pb-3 font-semibold">Product</th>
                  <th className="pb-3 font-semibold text-right">Change</th>
                  <th className="pb-3 font-semibold text-right">Stock After</th>
                  <th className="pb-3 font-semibold">Reference</th>
                  <th className="pb-3 font-semibold">Reason</th>
                  <th className="pb-3 font-semibold">User</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {transactions.map((tx) => {
                  const isPositive = tx.quantity_change > 0;
                  return (
                    <tr key={tx.id} className="hover:bg-slate-800/40">
                      <td className="py-3 text-slate-400 whitespace-nowrap">
                        {new Date(tx.created_at).toLocaleString()}
                      </td>
                      <td className="py-3">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                          tx.type === 'SALE'
                            ? 'bg-blue-500/15 text-blue-400 border border-blue-500/30'
                            : tx.type === 'RESTOCK'
                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                            : tx.type === 'DAMAGE'
                            ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                            : 'bg-purple-500/15 text-purple-400 border border-purple-500/30'
                        }`}>
                          {tx.type}
                        </span>
                      </td>
                      <td className="py-3 font-medium text-slate-200 max-w-[170px] truncate">
                        {tx.product_name}
                      </td>
                      <td className={`py-3 text-right font-bold ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {isPositive ? `+${tx.quantity_change}` : tx.quantity_change}
                      </td>
                      <td className="py-3 text-right font-semibold text-slate-200">
                        {tx.stock_after}
                      </td>
                      <td className="py-3 font-mono text-slate-400">
                        {tx.reference_id || '-'}
                      </td>
                      <td className="py-3 text-slate-400 max-w-[200px] truncate">
                        {tx.reason || '-'}
                      </td>
                      <td className="py-3 text-slate-300">
                        {tx.creator_name || 'System'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Stock Adjustment Modal */}
      <Modal
        isOpen={isAdjustModalOpen}
        onClose={() => setIsAdjustModalOpen(false)}
        title="Manual Stock Adjustment"
        maxWidth="md"
      >
        <form onSubmit={handleAdjustSubmit} className="space-y-4">
          {adjustError && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-400 text-xs flex items-center justify-between gap-2 animate-in fade-in">
              <span>{adjustError}</span>
              <button
                type="button"
                onClick={() => setAdjustError(null)}
                className="p-1 rounded text-rose-400 hover:text-rose-200 hover:bg-rose-500/20 transition-colors shrink-0"
                title="Dismiss"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">
              Target Product *
            </label>
            <select
              value={adjustForm.productId}
              onChange={(e) => setAdjustForm({ ...adjustForm, productId: parseInt(e.target.value, 10) })}
              className="w-full bg-slate-900 border border-slate-700/80 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
              required
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (Stock: {p.stock} {p.unit})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">
              Adjustment Type *
            </label>
            <select
              value={adjustForm.type}
              onChange={(e) => setAdjustForm({ ...adjustForm, type: e.target.value })}
              className="w-full bg-slate-900 border border-slate-700/80 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
            >
              <option value="RESTOCK">RESTOCK (+ Add inventory)</option>
              <option value="DAMAGE">DAMAGE (- Broken / Expired stock)</option>
              <option value="ADJUSTMENT">ADJUSTMENT (Audit correction +/-)</option>
              <option value="RETURN">RETURN (+ Customer return)</option>
            </select>
          </div>

          <Input
            label="Quantity *"
            type="number"
            min="1"
            value={adjustForm.quantityChange}
            onChange={(e) => setAdjustForm({ ...adjustForm, quantityChange: parseInt(e.target.value, 10) || 1 })}
            required
          />

          <Input
            label="Reason / Reference Note *"
            value={adjustForm.reason}
            onChange={(e) => setAdjustForm({ ...adjustForm, reason: e.target.value })}
            placeholder="e.g. Inward batch from supplier #PO-409"
            required
          />

          <div className="flex items-center justify-end gap-3 pt-3">
            <Button type="button" variant="outline" onClick={() => setIsAdjustModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">
              Confirm Stock Update
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
