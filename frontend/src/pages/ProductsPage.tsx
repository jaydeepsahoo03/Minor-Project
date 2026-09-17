import React, { useEffect, useState } from 'react';
import {
  Package,
  Plus,
  Search,
  Filter,
  Edit2,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Clock,
  DollarSign,
  X
} from 'lucide-react';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import { api } from '../services/api';
import { Product } from '../types';
import { useAuthStore } from '../store/useAuthStore';

export const ProductsPage: React.FC = () => {
  const { user } = useAuthStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    barcode: '',
    category: '',
    costPrice: 0,
    sellingPrice: 0,
    stock: 0,
    reorderLevel: 10,
    unit: 'Unit'
  });
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (formError) {
      const timer = setTimeout(() => setFormError(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [formError]);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const res = await api.products.getAll({
        search,
        category: categoryFilter !== 'All' ? categoryFilter : undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined
      });
      if (res.success) {
        setProducts(res.products);
      }
    } catch (err) {
      console.error('Error fetching products:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await api.products.getCategories();
      if (res.success) {
        setCategories(res.categories);
      }
    } catch (err) {
      console.error('Error fetching categories:', err);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    const timer = setTimeout(fetchProducts, 250);
    return () => clearTimeout(timer);
  }, [search, categoryFilter, statusFilter]);

  const handleOpenAdd = () => {
    setSelectedProduct(null);
    setFormData({
      name: '',
      sku: `SKU-${Date.now().toString().slice(-5)}`,
      barcode: '',
      category: categories[0] || 'Groceries',
      costPrice: 0,
      sellingPrice: 0,
      stock: 10,
      reorderLevel: 10,
      unit: 'Unit'
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (product: Product) => {
    setSelectedProduct(product);
    setFormData({
      name: product.name,
      sku: product.sku,
      barcode: product.barcode || '',
      category: product.category,
      costPrice: product.cost_price,
      sellingPrice: product.selling_price,
      stock: product.stock,
      reorderLevel: product.reorder_level,
      unit: product.unit
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    try {
      if (selectedProduct) {
        await api.products.update(selectedProduct.id, formData);
      } else {
        await api.products.create(formData);
      }
      setIsModalOpen(false);
      fetchProducts();
      fetchCategories();
    } catch (err: any) {
      setFormError(err.message || 'Failed to save product');
    }
  };

  const handleDeleteProduct = async () => {
    if (!selectedProduct) return;
    try {
      await api.products.delete(selectedProduct.id);
      setIsDeleteModalOpen(false);
      fetchProducts();
    } catch (err: any) {
      console.error('Failed to delete product:', err);
    }
  };

  // Live margin preview
  const calculatedMargin = formData.sellingPrice > 0
    ? Math.round(((formData.sellingPrice - formData.costPrice) / formData.sellingPrice) * 100)
    : 0;

  return (
    <div className="space-y-6 pb-12">
      {/* Action Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          {/* Search */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search SKU, name, barcode..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-800/90 border border-slate-700/80 rounded-xl pl-9 pr-4 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Category Dropdown */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-slate-800/90 border border-slate-700/80 rounded-xl px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-emerald-500"
          >
            <option value="All">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          {/* Status Dropdown */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-800/90 border border-slate-700/80 rounded-xl px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-emerald-500"
          >
            <option value="all">All Statuses</option>
            <option value="in_stock">In Stock</option>
            <option value="low_stock">Low Stock (≤ Reorder)</option>
            <option value="out_of_stock">Out of Stock</option>
            <option value="dead_stock">Dead Stock (&gt;30d no sales)</option>
          </select>
        </div>

        {/* Add Product Button (Admin / Manager) */}
        {user?.role !== 'cashier' && (
          <Button onClick={handleOpenAdd} className="w-full sm:w-auto flex items-center gap-1.5">
            <Plus className="w-4 h-4" />
            <span>Add Product</span>
          </Button>
        )}
      </div>

      {/* Products Table Card */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-white tracking-tight">
              Products Catalog ({products.length})
            </h3>
            <p className="text-xs text-slate-400">Inventory levels and selling margins</p>
          </div>
        </div>

        {loading ? (
          <div className="py-16 text-center text-slate-400 text-sm">
            <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
            Loading catalog...
          </div>
        ) : products.length === 0 ? (
          <div className="py-16 text-center text-slate-400 text-sm">
            No products match the selected filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 uppercase text-[10px]">
                  <th className="pb-3 font-semibold">SKU</th>
                  <th className="pb-3 font-semibold">Product Name</th>
                  <th className="pb-3 font-semibold">Category</th>
                  <th className="pb-3 font-semibold text-right">Cost (₹)</th>
                  <th className="pb-3 font-semibold text-right">Price (₹)</th>
                  <th className="pb-3 font-semibold text-right">Margin %</th>
                  <th className="pb-3 font-semibold text-right">Stock</th>
                  <th className="pb-3 font-semibold text-center">Status</th>
                  {user?.role !== 'cashier' && (
                    <th className="pb-3 font-semibold text-right">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {products.map((p) => {
                  const margin = p.selling_price > 0
                    ? Math.round(((p.selling_price - p.cost_price) / p.selling_price) * 100)
                    : 0;

                  const isLowStock = p.stock <= p.reorder_level && p.stock > 0;
                  const isOutOfStock = p.stock === 0;

                  return (
                    <tr key={p.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 font-mono text-slate-400">{p.sku}</td>
                      <td className="py-3 font-medium text-slate-100 max-w-[200px] truncate">
                        {p.name}
                      </td>
                      <td className="py-3 text-slate-400">{p.category}</td>
                      <td className="py-3 text-right text-slate-400">₹{p.cost_price.toFixed(2)}</td>
                      <td className="py-3 text-right font-semibold text-slate-100">
                        ₹{p.selling_price.toFixed(2)}
                      </td>
                      <td className="py-3 text-right">
                        <span className={`font-semibold ${margin >= 30 ? 'text-emerald-400' : 'text-amber-400'}`}>
                          {margin}%
                        </span>
                      </td>
                      <td className="py-3 text-right font-bold">
                        <span className={isOutOfStock ? 'text-rose-400' : isLowStock ? 'text-amber-400' : 'text-slate-200'}>
                          {p.stock} <span className="text-[10px] font-normal text-slate-500">{p.unit}</span>
                        </span>
                      </td>
                      <td className="py-3 text-center">
                        {isOutOfStock ? (
                          <Badge variant="rose" size="sm">Out of Stock</Badge>
                        ) : isLowStock ? (
                          <Badge variant="amber" size="sm">Low Stock</Badge>
                        ) : (
                          <Badge variant="emerald" size="sm">In Stock</Badge>
                        )}
                      </td>
                      {user?.role !== 'cashier' && (
                        <td className="py-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleOpenEdit(p)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-400 hover:bg-slate-700/60 transition-colors"
                              title="Edit"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            {user?.role === 'admin' && (
                              <button
                                onClick={() => {
                                  setSelectedProduct(p);
                                  setIsDeleteModalOpen(true);
                                }}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                                title="Delete"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Add / Edit Product Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={selectedProduct ? 'Edit Product' : 'Add New Product'}
        maxWidth="lg"
      >
        <form onSubmit={handleSaveProduct} className="space-y-4">
          {formError && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-400 text-xs flex items-center justify-between gap-2 animate-in fade-in">
              <span>{formError}</span>
              <button
                type="button"
                onClick={() => setFormError(null)}
                className="p-1 rounded text-rose-400 hover:text-rose-200 hover:bg-rose-500/20 transition-colors shrink-0"
                title="Dismiss"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Input
                label="Product Name *"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Organic Almond Milk 1L"
                required
              />
            </div>

            <Input
              label="SKU Code *"
              value={formData.sku}
              onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
              placeholder="e.g. GRO-ALM-01"
              required
            />

            <Input
              label="Barcode (Optional)"
              value={formData.barcode}
              onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
              placeholder="e.g. 890123456789"
            />

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">
                Category *
              </label>
              <input
                list="category-options"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full bg-slate-900 border border-slate-700/80 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
                placeholder="Select or type new"
                required
              />
              <datalist id="category-options">
                {categories.map(c => <option key={c} value={c} />)}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">
                Unit of Measure
              </label>
              <select
                value={formData.unit}
                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                className="w-full bg-slate-900 border border-slate-700/80 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
              >
                <option value="Unit">Unit / Piece</option>
                <option value="Pack">Pack</option>
                <option value="Bottle">Bottle</option>
                <option value="Jar">Jar</option>
                <option value="Box">Box</option>
                <option value="Kg">Kg</option>
                <option value="Liter">Liter</option>
              </select>
            </div>

            <Input
              label="Cost Price (₹) *"
              type="number"
              step="0.01"
              min="0"
              value={formData.costPrice}
              onChange={(e) => setFormData({ ...formData, costPrice: parseFloat(e.target.value) || 0 })}
              required
            />

            <Input
              label="Selling Price (₹) *"
              type="number"
              step="0.01"
              min="0"
              value={formData.sellingPrice}
              onChange={(e) => setFormData({ ...formData, sellingPrice: parseFloat(e.target.value) || 0 })}
              required
            />

            <Input
              label="Initial / Current Stock *"
              type="number"
              min="0"
              value={formData.stock}
              onChange={(e) => setFormData({ ...formData, stock: parseInt(e.target.value, 10) || 0 })}
              required
            />

            <Input
              label="Reorder Threshold *"
              type="number"
              min="0"
              value={formData.reorderLevel}
              onChange={(e) => setFormData({ ...formData, reorderLevel: parseInt(e.target.value, 10) || 0 })}
              required
            />
          </div>

          {/* Real-time Profit Margin Indicator */}
          <div className="p-3 bg-slate-800/80 border border-slate-700 rounded-xl flex items-center justify-between text-xs">
            <span className="text-slate-400">Estimated Gross Margin:</span>
            <span className={`font-bold ${calculatedMargin >= 30 ? 'text-emerald-400' : 'text-amber-400'}`}>
              ₹{(formData.sellingPrice - formData.costPrice).toFixed(2)} ({calculatedMargin}%)
            </span>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit">
              {selectedProduct ? 'Update Product' : 'Create Product'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title="Delete Product"
        maxWidth="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-300">
            Are you sure you want to deactivate <strong className="text-white">"{selectedProduct?.name}"</strong>? This will remove it from active POS checkout while preserving historical sales logs.
          </p>
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setIsDeleteModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDeleteProduct}>
              Deactivate
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
