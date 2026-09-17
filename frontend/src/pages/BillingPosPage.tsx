import React, { useState, useEffect } from 'react';
import {
  Search,
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  CheckCircle2,
  FileText,
  Printer,
  CreditCard,
  Banknote,
  Smartphone,
  User,
  Phone,
  Mail,
  Tag,
  Percent,
  Sparkles,
  AlertCircle,
  X,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import { api } from '../services/api';
import { Product, Sale } from '../types';
import { useCartStore } from '../store/useCartStore';

export const BillingPosPage: React.FC = () => {
  const {
    items,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
    discountRate,
    setDiscountRate,
    taxRate,
    setTaxRate,
    paymentMethod,
    setPaymentMethod,
    customer,
    setCustomer,
    notes,
    setNotes,
    getSubtotal,
    getDiscountAmount,
    getTaxAmount,
    getTotalAmount,
    getItemCount
  } = useCartStore();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [isCustomerExpanded, setIsCustomerExpanded] = useState<boolean>(false);

  // Checkout process & modal
  const [isCheckingOut, setIsCheckingOut] = useState<boolean>(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [completedSale, setCompletedSale] = useState<Sale | null>(null);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState<boolean>(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState<boolean>(false);
  const [pdfActionError, setPdfActionError] = useState<string | null>(null);

  const fetchCatalog = async () => {
    try {
      setLoading(true);
      const [prodRes, catRes] = await Promise.all([
        api.products.getAll({ search: searchQuery, category: selectedCategory !== 'All' ? selectedCategory : undefined }),
        api.products.getCategories()
      ]);
      if (prodRes.success) setProducts(prodRes.products);
      if (catRes.success) setCategories(catRes.categories);
    } catch (err) {
      console.error('Failed to load POS catalog:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchCatalog, 200);
    return () => clearTimeout(timer);
  }, [searchQuery, selectedCategory]);

  // Auto-dismiss checkout error after 5 seconds
  useEffect(() => {
    if (checkoutError) {
      const timer = setTimeout(() => setCheckoutError(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [checkoutError]);

  // Clear checkout error when user edits customer info or cart items
  useEffect(() => {
    if (checkoutError) {
      setCheckoutError(null);
    }
  }, [customer.name, customer.phone, customer.email, items.length]);

  const handleAddToCart = (product: Product) => {
    try {
      setCheckoutError(null);
      addItem(product, 1);
    } catch (err: any) {
      setCheckoutError(err.message);
    }
  };

  const handleCheckout = async () => {
    if (items.length === 0) {
      setCheckoutError('Cart is empty. Please add items to checkout.');
      return;
    }

    setIsCheckingOut(true);
    setCheckoutError(null);

    try {
      const customerPayload = customer.name.trim()
        ? {
            name: customer.name.trim(),
            phone: customer.phone.trim() || null,
            email: customer.email.trim() || null
          }
        : null;

      const payload = {
        customer: customerPayload,
        items: items.map(i => ({
          productId: i.product.id,
          quantity: i.quantity
        })),
        discountRate,
        taxRate,
        paymentMethod,
        notes: notes.trim() ? notes : null
      };

      const res = await api.sales.create(payload);
      if (res.success) {
        setCompletedSale(res.sale);
        setIsInvoiceModalOpen(true);
        clearCart();
        // Refresh catalog so live stock levels are immediately up to date
        fetchCatalog();
      }
    } catch (err: any) {
      setCheckoutError(err.message || 'Checkout failed');
    } finally {
      setIsCheckingOut(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!completedSale) return;
    try {
      setIsDownloadingPdf(true);
      setPdfActionError(null);
      await api.sales.downloadInvoicePdf(completedSale.id, completedSale.invoice_number);
    } catch (err: any) {
      console.error('Failed to download invoice PDF:', err);
      setPdfActionError(err.message || 'Could not download invoice PDF');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handlePrintPdf = async () => {
    if (!completedSale) return;
    try {
      setIsDownloadingPdf(true);
      setPdfActionError(null);
      await api.sales.openInvoicePdf(completedSale.id);
    } catch (err: any) {
      console.error('Failed to open invoice PDF for printing:', err);
      setPdfActionError(err.message || 'Could not preview invoice PDF');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  return (
    <div className="h-[calc(100vh-6.5rem)] flex flex-col lg:flex-row gap-6 pb-2 select-none">
      {/* Left Column: Product Selection & Catalog Grid */}
      <div className="flex-1 flex flex-col gap-4 min-w-0">
        {/* Search & Category Tabs */}
        <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-4 shadow-lg flex flex-col gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search product by name, SKU, or scan barcode..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              autoFocus
            />
          </div>

          {/* Category Chips */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
            <button
              onClick={() => setSelectedCategory('All')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                selectedCategory === 'All'
                  ? 'bg-emerald-500 text-slate-950 shadow-sm shadow-emerald-500/20'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-700/60'
              }`}
            >
              All Items
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  selectedCategory === cat
                    ? 'bg-emerald-500 text-slate-950 shadow-sm shadow-emerald-500/20'
                    : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-700/60'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Products Grid */}
        <div className="flex-1 overflow-y-auto pr-1">
          {loading ? (
            <div className="h-64 flex items-center justify-center text-slate-400 text-sm">
              <div className="w-5 h-5 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mr-2"></div>
              Loading products...
            </div>
          ) : products.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-slate-400 text-sm">
              No products found matching query.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3.5">
              {products.map((p) => {
                const isOutOfStock = p.stock === 0;
                const isLowStock = p.stock <= p.reorder_level && p.stock > 0;

                return (
                  <div
                    key={p.id}
                    onClick={() => !isOutOfStock && handleAddToCart(p)}
                    className={`bg-slate-800/80 border rounded-xl p-4 flex flex-col justify-between transition-all duration-150 ${
                      isOutOfStock
                        ? 'opacity-50 border-slate-800 cursor-not-allowed'
                        : 'border-slate-700/80 hover:border-emerald-500/50 hover:shadow-lg hover:shadow-emerald-500/5 hover:-translate-y-0.5 cursor-pointer active:scale-95'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-1 mb-1.5">
                        <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">{p.sku}</span>
                        {isOutOfStock ? (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-400 border border-rose-500/30">
                            Out
                          </span>
                        ) : isLowStock ? (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30">
                            Low
                          </span>
                        ) : null}
                      </div>
                      <h4 className="text-xs font-semibold text-slate-100 line-clamp-2 leading-snug">
                        {p.name}
                      </h4>
                    </div>

                    <div className="mt-4 pt-2 border-t border-slate-700/60 flex items-center justify-between">
                      <div>
                        <span className="text-xs text-slate-400 block font-normal text-[10px]">Stock: {p.stock}</span>
                        <span className="text-sm font-bold text-emerald-400">
                          ₹{p.selling_price.toFixed(2)}
                        </span>
                      </div>
                      <button
                        disabled={isOutOfStock}
                        className="w-7 h-7 rounded-lg bg-emerald-500/10 hover:bg-emerald-500 text-emerald-400 hover:text-slate-950 flex items-center justify-center transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right Column: Active Cart Terminal */}
      <div className="w-full lg:w-[460px] xl:w-[500px] 2xl:w-[540px] bg-slate-800/90 border border-slate-700/80 rounded-2xl flex flex-col shadow-2xl overflow-hidden shrink-0">
        {/* Cart Header */}
        <div className="p-3.5 px-4 border-b border-slate-700/80 bg-slate-900/60 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <ShoppingCart className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-white tracking-wide">Active Order</h3>
                <Badge variant="emerald" size="sm">
                  {getItemCount()} {getItemCount() === 1 ? 'item' : 'items'}
                </Badge>
              </div>
              {items.length > 0 && (
                <p className="text-[10px] text-slate-400 font-mono">
                  {items.length} unique {items.length === 1 ? 'product' : 'products'}
                </p>
              )}
            </div>
          </div>
          {items.length > 0 && (
            <button
              onClick={clearCart}
              className="text-xs text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 px-2.5 py-1 rounded-lg transition-colors flex items-center gap-1"
            >
              <Trash2 className="w-3 h-3" />
              Clear All
            </button>
          )}
        </div>

        {/* Customer Bar: Collapsible to maximize cart items space */}
        <div className="bg-slate-900/40 border-b border-slate-800/80 text-xs shrink-0">
          <button
            type="button"
            onClick={() => setIsCustomerExpanded(!isCustomerExpanded)}
            className="w-full p-2.5 px-4 flex items-center justify-between hover:bg-slate-900/70 transition-colors text-left"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                customer.name.trim() ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-400'
              }`}>
                <User className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-200 truncate text-xs">
                    {customer.name.trim() ? customer.name : 'Walk-in Customer'}
                  </span>
                  {customer.phone.trim() && (
                    <span className="text-[10px] text-slate-400 font-mono">({customer.phone})</span>
                  )}
                </div>
                <p className="text-[10px] text-slate-500">
                  {customer.name.trim() ? 'Click to view / edit customer details' : 'Click to add customer details (optional)'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 text-slate-400 shrink-0">
              <span className="text-[11px] font-medium hidden sm:inline">
                {isCustomerExpanded ? 'Collapse' : customer.name.trim() ? 'Edit' : '+ Add Details'}
              </span>
              {isCustomerExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </div>
          </button>

          {/* Collapsible Fields */}
          {isCustomerExpanded && (
            <div className="p-3 pt-1 space-y-2 border-t border-slate-800/50 bg-slate-950/40 animate-in fade-in duration-150">
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="relative">
                  <User className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-500" />
                  <input
                    type="text"
                    placeholder="Customer Name"
                    value={customer.name}
                    onChange={(e) => setCustomer({ ...customer, name: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700/60 rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="relative">
                  <Phone className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-500" />
                  <input
                    type="text"
                    placeholder="Phone (Optional)"
                    value={customer.phone}
                    onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700/60 rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-500" />
                <input
                  type="email"
                  placeholder="Email (Optional)"
                  value={customer.email}
                  onChange={(e) => setCustomer({ ...customer, email: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700/60 rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          )}
        </div>

        {/* Cart Items List with generous room and card layout */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-2.5 scrollbar-thin">
          {items.length === 0 ? (
            <div className="h-full min-h-[240px] flex flex-col items-center justify-center text-slate-500 text-xs text-center border-2 border-dashed border-slate-800/80 rounded-xl p-6">
              <div className="w-12 h-12 rounded-2xl bg-slate-900/95 border border-slate-800 flex items-center justify-center text-slate-600 mb-3 shadow-inner">
                <ShoppingCart className="w-6 h-6 stroke-1 text-slate-500" />
              </div>
              <span className="font-semibold text-slate-300 text-sm">No items in active order</span>
              <span className="text-xs text-slate-500 mt-1 max-w-[240px] leading-relaxed">
                Click any product card from catalog or search above to add items to this cart
              </span>
            </div>
          ) : (
            items.map(({ product, quantity }) => (
              <div
                key={product.id}
                className="bg-slate-900/70 hover:bg-slate-900 border border-slate-700/60 hover:border-slate-600 rounded-xl p-3.5 transition-all shadow-sm group"
              >
                {/* Top: Product info & delete */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-slate-100 text-sm leading-snug line-clamp-2 group-hover:text-emerald-300 transition-colors">
                      {product.name}
                    </h4>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <span className="text-[10px] font-mono text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded border border-slate-700/60">
                        {product.sku}
                      </span>
                      <span className="text-xs text-slate-400">
                        ₹{product.selling_price.toFixed(2)} each
                      </span>
                      {product.stock <= 5 && (
                        <span className="text-[10px] text-amber-400 font-medium">
                          ({product.stock} in stock)
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => removeItem(product.id)}
                    className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors shrink-0"
                    title="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Bottom: Stepper + Line Total */}
                <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between">
                  <div className="flex items-center gap-1.5 bg-slate-950/80 border border-slate-700/80 rounded-lg p-1">
                    <button
                      onClick={() => updateQuantity(product.id, quantity - 1)}
                      className="w-7 h-7 flex items-center justify-center text-slate-300 hover:text-white rounded-md hover:bg-slate-800 transition-colors"
                      title="Decrease quantity"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-8 text-center font-bold text-sm text-slate-100 font-mono">
                      {quantity}
                    </span>
                    <button
                      onClick={() => updateQuantity(product.id, quantity + 1)}
                      disabled={quantity >= product.stock}
                      className={`w-7 h-7 flex items-center justify-center rounded-md transition-colors ${
                        quantity >= product.stock
                          ? 'text-slate-600 cursor-not-allowed'
                          : 'text-slate-300 hover:text-white hover:bg-slate-800'
                      }`}
                      title={quantity >= product.stock ? `Max stock available: ${product.stock}` : "Increase quantity"}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider block">Line Total</span>
                    <span className="text-base font-bold text-emerald-400 font-mono">
                      ₹{(product.selling_price * quantity).toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Billing Calculations & Payment Drawer */}
        <div className="p-3.5 px-4 bg-slate-900/80 border-t border-slate-700/80 space-y-2.5 shrink-0">
          {checkoutError && (
            <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center justify-between gap-2 animate-in fade-in">
              <div className="flex items-center gap-2 min-w-0">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span className="truncate">{checkoutError}</span>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutError(null)}
                className="p-1 rounded text-rose-400 hover:text-rose-200 hover:bg-rose-500/20 transition-colors shrink-0"
                title="Dismiss"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Discount & Tax Options in compact row */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="flex items-center justify-between bg-slate-900 border border-slate-700/60 rounded-lg px-2.5 py-1.5">
              <div className="flex items-center gap-1.5 text-slate-400">
                <Tag className="w-3.5 h-3.5" />
                <span className="text-[11px] font-medium">Disc %</span>
              </div>
              <input
                type="number"
                min="0"
                max="100"
                value={discountRate}
                onChange={(e) => setDiscountRate(parseFloat(e.target.value) || 0)}
                className="w-12 bg-transparent text-right font-bold text-slate-100 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between bg-slate-900 border border-slate-700/60 rounded-lg px-2.5 py-1.5">
              <div className="flex items-center gap-1.5 text-slate-400">
                <Percent className="w-3.5 h-3.5" />
                <span className="text-[11px] font-medium">GST</span>
              </div>
              <select
                value={taxRate}
                onChange={(e) => setTaxRate(parseFloat(e.target.value) || 0)}
                className="bg-transparent text-right font-bold text-slate-100 focus:outline-none cursor-pointer"
              >
                <option value="0" className="bg-slate-900">0%</option>
                <option value="5" className="bg-slate-900">5%</option>
                <option value="12" className="bg-slate-900">12%</option>
                <option value="18" className="bg-slate-900">18%</option>
              </select>
            </div>
          </div>

          {/* Subtotal / Breakdown */}
          <div className="space-y-1 text-xs text-slate-400 pt-1 border-t border-slate-800">
            <div className="flex justify-between">
              <span>Subtotal:</span>
              <span className="text-slate-200 font-mono">₹{getSubtotal().toFixed(2)}</span>
            </div>
            {discountRate > 0 && (
              <div className="flex justify-between text-emerald-400">
                <span>Discount ({discountRate}%):</span>
                <span className="font-mono">- ₹{getDiscountAmount().toFixed(2)}</span>
              </div>
            )}
            {taxRate > 0 && (
              <div className="flex justify-between">
                <span>GST ({taxRate}%):</span>
                <span className="text-slate-200 font-mono">₹{getTaxAmount().toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between items-baseline text-sm font-bold text-white pt-1.5 border-t border-slate-800">
              <span>Total Payable:</span>
              <span className="text-emerald-400 text-lg font-mono">₹{getTotalAmount().toFixed(2)}</span>
            </div>
          </div>

          {/* Payment Method Selector */}
          <div>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => setPaymentMethod('cash')}
                className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                  paymentMethod === 'cash'
                    ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50 shadow-sm'
                    : 'bg-slate-900 text-slate-400 border-slate-700/60 hover:text-slate-200'
                }`}
              >
                <Banknote className="w-3.5 h-3.5" />
                <span>Cash</span>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('card')}
                className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                  paymentMethod === 'card'
                    ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50 shadow-sm'
                    : 'bg-slate-900 text-slate-400 border-slate-700/60 hover:text-slate-200'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Card</span>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('upi')}
                className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                  paymentMethod === 'upi'
                    ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50 shadow-sm'
                    : 'bg-slate-900 text-slate-400 border-slate-700/60 hover:text-slate-200'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>UPI</span>
              </button>
            </div>
          </div>

          {/* Checkout Button */}
          <Button
            size="lg"
            onClick={handleCheckout}
            disabled={items.length === 0 || isCheckingOut}
            isLoading={isCheckingOut}
            className="w-full font-bold shadow-emerald-500/25 py-2.5 text-base"
          >
            Complete Checkout (₹{getTotalAmount().toFixed(2)})
          </Button>
        </div>
      </div>

      {/* Invoice Receipt Modal */}
      <Modal
        isOpen={isInvoiceModalOpen}
        onClose={() => setIsInvoiceModalOpen(false)}
        title="Checkout Completed"
        maxWidth="lg"
      >
        {completedSale && (
          <div className="space-y-5">
            {/* Header Success */}
            <div className="text-center py-2">
              <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto mb-2">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">Bill Generated Successfully!</h3>
              <p className="text-xs font-mono text-emerald-400 mt-0.5">
                Invoice #{completedSale.invoice_number}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Stock automatically deducted & logged in inventory transaction history.
              </p>
            </div>

            {/* Receipt Summary Card */}
            <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 text-xs space-y-2.5 font-mono">
              <div className="flex justify-between border-b border-slate-800 pb-2">
                <span className="text-slate-400">Customer:</span>
                <span className="text-slate-200">{completedSale.customer_name || 'Walk-in Customer'}</span>
              </div>
              <div className="flex justify-between border-b border-slate-800 pb-2">
                <span className="text-slate-400">Payment Mode:</span>
                <span className="text-emerald-400 uppercase font-bold">{completedSale.payment_method}</span>
              </div>

              {/* Items */}
              <div className="pt-1 space-y-1.5">
                {completedSale.items?.map((it) => (
                  <div key={it.id} className="flex justify-between text-slate-300">
                    <span>{it.quantity}x {it.product_name || `Product #${it.product_id}`}</span>
                    <span>₹{it.total_price.toFixed(2)}</span>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-slate-800 space-y-1">
                <div className="flex justify-between text-slate-400">
                  <span>Subtotal:</span>
                  <span>₹{completedSale.subtotal.toFixed(2)}</span>
                </div>
                {completedSale.discount_amount > 0 && (
                  <div className="flex justify-between text-emerald-400">
                    <span>Discount:</span>
                    <span>- ₹{completedSale.discount_amount.toFixed(2)}</span>
                  </div>
                )}
                {completedSale.tax_amount > 0 && (
                  <div className="flex justify-between text-slate-400">
                    <span>GST ({completedSale.tax_rate}%):</span>
                    <span>₹{completedSale.tax_amount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-bold text-white pt-1 border-t border-slate-800">
                  <span>Grand Total:</span>
                  <span className="text-emerald-400">₹{completedSale.total_amount.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Actions */}
            {pdfActionError && (
              <p className="text-xs text-rose-400 text-right animate-in fade-in">{pdfActionError}</p>
            )}
            <div className="flex items-center justify-end gap-3 pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  setIsInvoiceModalOpen(false);
                  setPdfActionError(null);
                }}
              >
                New Sale
              </Button>
              <Button
                variant="secondary"
                onClick={handlePrintPdf}
                disabled={isDownloadingPdf}
                className="flex items-center gap-2"
              >
                <Printer className="w-4 h-4" />
                <span>Print / Preview</span>
              </Button>
              <Button
                onClick={handleDownloadPdf}
                disabled={isDownloadingPdf}
                isLoading={isDownloadingPdf}
                className="flex items-center gap-2"
              >
                <FileText className="w-4 h-4" />
                <span>Download PDF</span>
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
