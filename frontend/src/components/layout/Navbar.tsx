import React, { useEffect, useState, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Bell, Plus, AlertTriangle, X, Check, ArrowRight } from 'lucide-react';
import { Button } from '../common/Button';
import { api } from '../../services/api';

export const Navbar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [lowStockAlerts, setLowStockAlerts] = useState<any[]>([]);
  const [dismissedIds, setDismissedIds] = useState<Set<number>>(new Set());
  const [showAlertMenu, setShowAlertMenu] = useState<boolean>(false);
  const alertMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchAlerts = async () => {
      try {
        const res = await api.recommendations.getLowStock();
        if (res.success) {
          setLowStockAlerts(res.alerts || []);
        }
      } catch {
        // silent fail in navbar polling
      }
    };

    fetchAlerts();
    const interval = setInterval(fetchAlerts, 30000); // 30s poll
    return () => clearInterval(interval);
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (alertMenuRef.current && !alertMenuRef.current.contains(e.target as Node)) {
        setShowAlertMenu(false);
      }
    };

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowAlertMenu(false);
    };

    if (showAlertMenu) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleEscape);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [showAlertMenu]);

  const activeAlerts = lowStockAlerts.filter(a => !dismissedIds.has(a.productId));
  const lowStockCount = activeAlerts.length;

  const handleDismissAlert = (productId: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setDismissedIds(prev => new Set(prev).add(productId));
  };

  const handleDismissAll = (e: React.MouseEvent) => {
    e.stopPropagation();
    const allIds = new Set(lowStockAlerts.map(a => a.productId));
    setDismissedIds(allIds);
  };

  const getPageTitle = () => {
    switch (location.pathname) {
      case '/':
        return { title: 'Dashboard', desc: 'Real-time sales performance & store KPIs' };
      case '/billing':
        return { title: 'Point of Sale (POS)', desc: 'Fast checkout, inventory deduction & PDF bills' };
      case '/products':
        return { title: 'Product Catalog', desc: 'Manage products, prices, margins & barcodes' };
      case '/inventory':
        return { title: 'Inventory Management', desc: 'Live stock tracking, adjustments & audit trail' };
      case '/recommendations':
        return { title: 'Retail Intelligence Hub', desc: 'Demand forecasting, dead stock & health score' };
      case '/reports':
        return { title: 'Financial & Sales Reports', desc: 'Detailed profit, turnover & CSV export' };
      case '/profile':
        return { title: 'User Profile', desc: 'View and manage your account details & preferences' };
      default:
        return { title: 'InsightCart', desc: 'Store Management System' };
    }
  };

  const { title, desc } = getPageTitle();

  return (
    <header className="h-16 bg-white/80 dark:bg-slate-900/60 border-b border-slate-200/80 dark:border-slate-800/80 px-8 flex items-center justify-between backdrop-blur-md sticky top-0 z-30 transition-colors duration-200">
      {/* Title & Subtitle */}
      <div>
        <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">{title}</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">{desc}</p>
      </div>

      {/* Right Side Actions */}
      <div className="flex items-center gap-4">
        {/* System Status */}
        <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 text-xs text-slate-700 dark:text-slate-300">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span className="font-semibold">System Active</span>
        </div>

        {/* Low Stock Notifications */}
        <div className="relative" ref={alertMenuRef}>
          <button
            onClick={() => setShowAlertMenu(!showAlertMenu)}
            className="relative p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors"
            title="Stock Alerts"
          >
            <Bell className="w-5 h-5" />
            {lowStockCount > 0 && (
              <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white shadow-sm">
                {lowStockCount}
              </span>
            )}
          </button>

          {showAlertMenu && (
            <div className="absolute right-0 mt-2 w-88 sm:w-96 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/90 rounded-2xl shadow-2xl py-2 z-50 animate-in fade-in zoom-in-95 overflow-hidden">
              {/* Dropdown Header */}
              <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950/40">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    Low Stock Alerts ({lowStockCount})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {lowStockCount > 0 && (
                    <button
                      onClick={handleDismissAll}
                      className="text-[11px] text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
                    >
                      Dismiss All
                    </button>
                  )}
                  <button
                    onClick={() => setShowAlertMenu(false)}
                    className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded"
                    title="Close"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Alert Items List */}
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-800/60">
                {activeAlerts.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400 flex flex-col items-center gap-1.5">
                    <Check className="w-6 h-6 text-emerald-400" />
                    <span>All low-stock alerts cleared!</span>
                  </div>
                ) : (
                  activeAlerts.map((alert) => (
                    <div
                      key={alert.productId}
                      className="p-3 hover:bg-slate-800/50 transition-colors flex items-center justify-between gap-2 group cursor-pointer"
                      onClick={() => {
                        setShowAlertMenu(false);
                        navigate('/inventory');
                      }}
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-slate-200 truncate group-hover:text-emerald-400 transition-colors">
                          {alert.productName}
                        </p>
                        <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-1">
                          <span>Stock: <strong className="text-rose-400 font-bold">{alert.currentStock}</strong></span>
                          <span>Reorder Level: {alert.reorderLevel}</span>
                          <span className="text-rose-400/80">(-{alert.deficit} units)</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={(e) => handleDismissAlert(alert.productId, e)}
                          className="p-1 rounded text-slate-500 hover:text-slate-200 hover:bg-slate-700/60 transition-colors"
                          title="Dismiss this alert"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Footer */}
              <div className="px-4 py-2 border-t border-slate-800/80 bg-slate-950/40 flex items-center justify-between text-[11px]">
                <button
                  onClick={() => {
                    setShowAlertMenu(false);
                    navigate('/inventory');
                  }}
                  className="text-emerald-400 hover:underline flex items-center gap-1 font-medium"
                >
                  <span>Open Inventory Restock</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
                <button
                  onClick={() => setShowAlertMenu(false)}
                  className="text-slate-400 hover:text-slate-300"
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Quick New Sale button */}
        {location.pathname !== '/billing' && (
          <Button
            size="sm"
            onClick={() => navigate('/billing')}
            className="flex items-center gap-1.5 font-semibold"
          >
            <Plus className="w-4 h-4" />
            <span>New Sale</span>
          </Button>
        )}
      </div>
    </header>
  );
};
