import React, { useRef, useState } from 'react';
import { Download, RefreshCw, Image, FileSpreadsheet, FileText, MoreVertical, Check } from 'lucide-react';
import { Card } from './Card';

interface ChartExportWrapperProps {
  title: string;
  subtitle?: string;
  data?: Array<Record<string, any>>;
  onRefresh?: () => void | Promise<void>;
  isLoading?: boolean;
  className?: string;
  heightClass?: string;
  badge?: React.ReactNode;
  headerControls?: React.ReactNode;
  children: React.ReactNode;
}

export const ChartExportWrapper: React.FC<ChartExportWrapperProps> = ({
  title,
  subtitle,
  data = [],
  onRefresh,
  isLoading = false,
  className = '',
  heightClass = 'h-72',
  badge,
  headerControls,
  children
}) => {
  const chartRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState<string | null>(null);

  // 1. Export as PNG using SVG -> Canvas
  const handleExportPng = () => {
    try {
      if (!chartRef.current) return;
      const svgElement = chartRef.current.querySelector('svg');
      if (!svgElement) {
        alert('Could not locate SVG chart element to export.');
        return;
      }

      const svgString = new XMLSerializer().serializeToString(svgElement);
      const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const URL = window.URL || window.webkitURL || window;
      const blobURL = URL.createObjectURL(svgBlob);

      const image = new window.Image();
      image.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = 2; // High DPI
        const width = svgElement.clientWidth || 600;
        const height = svgElement.clientHeight || 300;

        canvas.width = width * scale;
        canvas.height = (height + 70) * scale;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.scale(scale, scale);

        // Dark background
        ctx.fillStyle = '#090d16';
        ctx.fillRect(0, 0, width, height + 70);

        // Border
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1;
        ctx.strokeRect(1, 1, width - 2, height + 68);

        // Header Title
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 15px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
        ctx.fillText(`InsightCart: ${title}`, 20, 30);

        // Subtitle & Timestamp
        ctx.fillStyle = '#94a3b8';
        ctx.font = '11px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
        ctx.fillText(
          `${subtitle ? `${subtitle} • ` : ''}Generated on ${new Date().toLocaleString()}`,
          20,
          48
        );

        // Draw SVG chart onto canvas
        ctx.drawImage(image, 0, 60, width, height);

        const pngUrl = canvas.toDataURL('image/png');
        const downloadLink = document.createElement('a');
        downloadLink.download = `${title.toLowerCase().replace(/[^a-z0-9]/g, '_')}_chart.png`;
        downloadLink.href = pngUrl;
        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);
        URL.revokeObjectURL(blobURL);

        triggerFeedback('PNG exported successfully!');
      };
      image.src = blobURL;
    } catch (err) {
      console.error('Failed to export PNG:', err);
      alert('Error exporting PNG image.');
    } finally {
      setMenuOpen(false);
    }
  };

  // 2. Export Data as Excel / CSV
  const handleExportCsv = () => {
    try {
      if (!data || data.length === 0) {
        alert('No chart data points available to export.');
        return;
      }

      const keys = Object.keys(data[0]);
      const headerRow = keys.map(k => `"${k}"`).join(',');
      const rows = data.map(item =>
        keys.map(k => {
          const val = item[k];
          if (typeof val === 'string') return `"${val.replace(/"/g, '""')}"`;
          return val !== undefined && val !== null ? val : '';
        }).join(',')
      );

      const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headerRow, ...rows].join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', `${title.toLowerCase().replace(/[^a-z0-9]/g, '_')}_dataset.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      triggerFeedback('Excel CSV exported!');
    } catch (err) {
      console.error('Failed to export CSV:', err);
      alert('Error exporting CSV dataset.');
    } finally {
      setMenuOpen(false);
    }
  };

  // 3. Export as PDF (Printable High-Res Document)
  const handleExportPdf = () => {
    try {
      if (!chartRef.current) return;
      const svgElement = chartRef.current.querySelector('svg');
      const svgHtml = svgElement ? svgElement.outerHTML : '';

      const printWindow = window.open('', '_blank', 'width=900,height=700');
      if (!printWindow) {
        alert('Popup blocked. Please allow popups to generate PDF report.');
        return;
      }

      // Format data preview table if data exists
      let tableHtml = '';
      if (data && data.length > 0) {
        const keys = Object.keys(data[0]).slice(0, 6); // Top 6 columns
        tableHtml = `
          <h3 style="margin-top:24px; font-size:14px; font-family:sans-serif; color:#1e293b;">Data Breakdown</h3>
          <table style="width:100%; border-collapse:collapse; font-family:sans-serif; font-size:11px; margin-top:8px;">
            <thead>
              <tr style="background:#f1f5f9; text-align:left;">
                ${keys.map(k => `<th style="padding:6px 10px; border:1px solid #cbd5e1; text-transform:uppercase;">${k}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${data.slice(0, 20).map(row => `
                <tr>
                  ${keys.map(k => `<td style="padding:6px 10px; border:1px solid #e2e8f0;">${row[k]}</td>`).join('')}
                </tr>
              `).join('')}
            </tbody>
          </table>
        `;
      }

      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>${title} - InsightCart Report</title>
            <style>
              body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 24px; color: #0f172a; margin: 0; }
              .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 20px; }
              .title { font-size: 20px; font-weight: bold; margin: 0; }
              .subtitle { font-size: 12px; color: #64748b; margin-top: 4px; }
              .badge { font-size: 11px; font-weight: bold; background: #e0f2fe; color: #0369a1; padding: 4px 8px; border-radius: 6px; }
              .chart-container { background: #0f172a; border-radius: 12px; padding: 16px; margin-bottom: 20px; display: flex; justify-content: center; }
              svg text { fill: #f8fafc !important; }
              @media print {
                body { padding: 0; }
                .no-print { display: none; }
              }
            </style>
          </head>
          <body>
            <div class="header">
              <div>
                <h1 class="title">${title}</h1>
                <div class="subtitle">${subtitle || 'InsightCart Store Analytics & Visual Intelligence'} • Generated: ${new Date().toLocaleString()}</div>
              </div>
              <div class="badge">InsightCart Intelligence</div>
            </div>
            <div class="chart-container">
              ${svgHtml}
            </div>
            ${tableHtml}
            <script>
              window.onload = function() {
                setTimeout(function() {
                  window.print();
                }, 400);
              };
            </script>
          </body>
        </html>
      `);
      printWindow.document.close();

      triggerFeedback('PDF print dialog opened!');
    } catch (err) {
      console.error('Failed to export PDF:', err);
      alert('Error initiating PDF export.');
    } finally {
      setMenuOpen(false);
    }
  };

  const triggerFeedback = (msg: string) => {
    setDownloadSuccess(msg);
    setTimeout(() => setDownloadSuccess(null), 2500);
  };

  return (
    <Card className={`relative flex flex-col ${className}`}>
      {/* Chart Card Header */}
      <div className="flex items-start justify-between gap-4 mb-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">{title}</h3>
            {badge}
          </div>
          {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {headerControls}

          {/* Refresh Button */}
          {onRefresh && (
            <button
              onClick={() => onRefresh()}
              disabled={isLoading}
              title="Refresh chart data"
              className="p-1.5 text-slate-400 hover:text-emerald-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-emerald-500' : ''}`} />
            </button>
          )}

          {/* Export Menu Dropdown */}
          <div className="relative">
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              title="Export Chart"
              className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5 text-emerald-500" />
            </button>

            {menuOpen && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setMenuOpen(false)}
                />
                <div className="absolute right-0 top-full mt-1.5 w-44 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl shadow-2xl py-1 z-30 text-xs text-slate-700 dark:text-slate-200 divide-y divide-slate-100 dark:divide-slate-800">
                  <div className="px-3 py-1.5 text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                    Export Visualization
                  </div>
                  <div className="py-1">
                    <button
                      onClick={handleExportPng}
                      className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition-colors"
                    >
                      <Image className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Export as PNG</span>
                    </button>
                    <button
                      onClick={handleExportCsv}
                      className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition-colors"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-blue-500" />
                      <span>Export as Excel (CSV)</span>
                    </button>
                    <button
                      onClick={handleExportPdf}
                      className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-800 text-left transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5 text-purple-400" />
                      <span>Export as PDF Document</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Success Notification Toast */}
      {downloadSuccess && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 px-3 py-1 bg-emerald-500 text-slate-950 text-[11px] font-bold rounded-full shadow-lg flex items-center gap-1.5 animate-in fade-in">
          <Check className="w-3 h-3" />
          <span>{downloadSuccess}</span>
        </div>
      )}

      {/* Chart Canvas Area */}
      <div ref={chartRef} className={`w-full ${heightClass} flex items-center justify-center`}>
        {children}
      </div>
    </Card>
  );
};
