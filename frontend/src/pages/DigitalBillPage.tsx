import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Sparkles,
  Download,
  Printer,
  CheckCircle2,
  Calendar,
  CreditCard,
  User,
  Phone,
  FileText,
  AlertTriangle,
  ArrowLeft,
  ShieldCheck,
  ShoppingBag
} from 'lucide-react';
import { api } from '../services/api';
import { Sale } from '../types';

export const DigitalBillPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();

  const [sale, setSale] = useState<Sale | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    const fetchBill = async () => {
      if (!token) {
        setError('No receipt token was provided.');
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        const res = await api.sales.getPublicBill(token);
        if (res.success && res.sale) {
          setSale(res.sale);
        } else {
          setError('Could not locate the requested digital receipt.');
        }
      } catch (err: any) {
        setError(err.message || 'The digital receipt could not be found or the link has expired.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchBill();
  }, [token]);

  const handleDownloadPdf = async () => {
    if (!token || !sale) return;
    try {
      setIsDownloading(true);
      await api.sales.downloadPublicBillPdf(token, sale.invoice_number);
    } catch (err: any) {
      alert(err.message || 'Failed to download PDF invoice.');
    } finally {
      setIsDownloading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4 text-center">
        <div className="w-10 h-10 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-sm font-semibold text-slate-300">Retrieving digital bill from InsightCart...</p>
      </div>
    );
  }

  if (error || !sale) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full bg-slate-850 border border-slate-700/80 rounded-3xl p-8 text-center shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center mx-auto mb-4 text-rose-400">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-white mb-2">Receipt Not Found</h2>
          <p className="text-xs text-slate-400 mb-6 leading-relaxed">
            {error || 'This digital bill link may be invalid or has expired.'}
          </p>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors shadow-lg shadow-emerald-600/20"
          >
            <ArrowLeft className="w-4 h-4" />
            Go to InsightCart
          </Link>
        </div>
      </div>
    );
  }

  const items = sale.items || [];

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-100 py-8 px-4 sm:px-6">
      {/* Print-specific style */}
      <style>{`
        @media print {
          body { background: white !important; color: black !important; }
          .no-print { display: none !important; }
          .receipt-box { border: 1px solid #ccc !important; box-shadow: none !important; background: white !important; color: black !important; }
          .receipt-box * { color: black !important; }
          .receipt-accent { color: #059669 !important; }
        }
      `}</style>

      <div className="max-w-xl mx-auto space-y-6">
        {/* Top Action Bar (No-Print) */}
        <div className="no-print flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center text-white shadow-md">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div>
              <span className="text-sm font-bold tracking-tight text-white">InsightCart</span>
              <span className="block text-[10px] text-slate-400 font-mono">Digital Bill Portal</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              type="button"
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm"
              title="Print Receipt"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Print</span>
            </button>

            <button
              onClick={handleDownloadPdf}
              disabled={isDownloading}
              type="button"
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-lg shadow-emerald-600/20 disabled:opacity-50"
              title="Download Official PDF"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isDownloading ? 'Saving...' : 'PDF Bill'}</span>
            </button>
          </div>
        </div>

        {/* The Digital Retail Receipt Box */}
        <div className="receipt-box bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-xl relative overflow-hidden">
          {/* Success Ribbon */}
          <div className="flex items-center justify-center gap-2 py-1.5 px-3 bg-emerald-500/10 border border-emerald-500/20 rounded-full text-emerald-400 text-xs font-semibold mb-6 mx-auto w-fit">
            <CheckCircle2 className="w-4 h-4" />
            <span>Verified Purchase Receipt</span>
          </div>

          {/* Store Branding Header */}
          <div className="text-center pb-6 border-b border-dashed border-slate-800">
            <h1 className="text-2xl font-black tracking-tight text-white">
              Insight<span className="text-emerald-400">Cart</span> Store
            </h1>
            <p className="text-xs text-slate-400 mt-1">Smart Retail & Sales Intelligence System</p>
            <p className="text-[11px] text-slate-400 mt-0.5">124 Commercial Plaza, Market District</p>
            <p className="text-[11px] text-slate-400">GSTIN: 27AABCR1234F1Z8 • Phone: +91 98200 12345</p>
          </div>

          {/* Invoice Meta Grid */}
          <div className="grid grid-cols-2 gap-4 py-5 text-xs border-b border-dashed border-slate-800">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Invoice Number</span>
              <span className="text-sm font-bold text-white font-mono">{sale.invoice_number}</span>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Date & Time</span>
              <span className="text-xs font-medium text-slate-200">
                {new Date(sale.created_at).toLocaleString('en-IN', {
                  dateStyle: 'medium',
                  timeStyle: 'short'
                })}
              </span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Billed To</span>
              <span className="font-semibold text-slate-200">{sale.customer_name || 'Walk-in Customer'}</span>
              {sale.customer_phone && (
                <span className="block text-[11px] text-slate-400">{sale.customer_phone}</span>
              )}
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Payment Method</span>
              <span className="inline-block px-2 py-0.5 mt-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                {sale.payment_method}
              </span>
            </div>
          </div>

          {/* Itemized Table */}
          <div className="py-5 border-b border-dashed border-slate-800">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-slate-400 uppercase text-[10px] font-bold border-b border-slate-800/80">
                  <th className="text-left pb-2 font-bold">Item</th>
                  <th className="text-center pb-2 font-bold">Qty</th>
                  <th className="text-right pb-2 font-bold">Price</th>
                  <th className="text-right pb-2 font-bold">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-850">
                {items.map((item, idx) => (
                  <tr key={idx} className="group">
                    <td className="py-2.5 pr-2">
                      <span className="font-medium text-slate-200 block truncate max-w-[200px] sm:max-w-[260px]">
                        {item.product_name || `Product #${item.product_id}`}
                      </span>
                      {item.product_sku && (
                        <span className="text-[10px] text-slate-400 font-mono">{item.product_sku}</span>
                      )}
                    </td>
                    <td className="py-2.5 text-center text-slate-300 font-mono">{item.quantity}</td>
                    <td className="py-2.5 text-right text-slate-400 font-mono">₹{item.unit_price.toFixed(2)}</td>
                    <td className="py-2.5 text-right font-semibold text-slate-100 font-mono">₹{item.total_price.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Calculations Summary */}
          <div className="py-5 space-y-2 text-xs border-b border-dashed border-slate-800">
            <div className="flex justify-between text-slate-400">
              <span>Subtotal:</span>
              <span className="font-mono text-slate-200">₹{sale.subtotal.toFixed(2)}</span>
            </div>

            {sale.discount_amount > 0 && (
              <div className="flex justify-between text-emerald-400">
                <span>Discount ({sale.discount_rate}%):</span>
                <span className="font-mono font-semibold">- ₹{sale.discount_amount.toFixed(2)}</span>
              </div>
            )}

            {sale.tax_amount > 0 && (
              <div className="flex justify-between text-slate-400">
                <span>GST Tax ({sale.tax_rate}%):</span>
                <span className="font-mono text-slate-200">₹{sale.tax_amount.toFixed(2)}</span>
              </div>
            )}

            <div className="flex justify-between items-baseline pt-3 text-base font-bold text-white border-t border-slate-800">
              <span className="text-sm uppercase tracking-wider text-slate-300">Total Paid:</span>
              <span className="text-xl font-extrabold text-emerald-400 font-mono">
                ₹{sale.total_amount.toFixed(2)}
              </span>
            </div>
          </div>

          {/* Notes if present */}
          {sale.notes && (
            <div className="py-3 text-[11px] text-slate-400 border-b border-dashed border-slate-800">
              <strong className="text-slate-300">Notes: </strong>{sale.notes}
            </div>
          )}

          {/* Digital Receipt Verification Footer */}
          <div className="pt-6 text-center space-y-2">
            <p className="text-[11px] text-slate-400 max-w-sm mx-auto leading-relaxed">
              This is a legally valid computer-generated digital tax invoice issued by InsightCart.
            </p>

            <div className="pt-1 text-[10px] text-slate-400 flex items-center justify-center gap-1.5 font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>Cryptographically Verified • Reference Token: {sale.receipt_token?.slice(0, 12)}...</span>
            </div>
          </div>
        </div>

        {/* Back link */}
        <div className="no-print text-center pt-2">
          <Link
            to="/login"
            className="text-xs text-slate-400 hover:text-slate-200 transition-colors"
          >
            Powered by InsightCart Retail Intelligence & POS System
          </Link>
        </div>
      </div>
    </div>
  );
};

