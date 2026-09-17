import { ReportRepository } from '../repositories/ReportRepository';

export class ReportService {
  private reportRepo: ReportRepository;

  constructor() {
    this.reportRepo = new ReportRepository();
  }

  getSalesReport(startDate?: string, endDate?: string) {
    return this.reportRepo.getSalesReport(startDate, endDate);
  }

  getInventoryReport() {
    return this.reportRepo.getInventoryValuationReport();
  }

  getProfitabilityReport(startDate?: string, endDate?: string) {
    return this.reportRepo.getProfitabilityReport(startDate, endDate);
  }

  generateSalesCsv(startDate?: string, endDate?: string): string {
    const data = this.reportRepo.getSalesReport(startDate, endDate);
    const headers = ['Invoice #', 'Date', 'Customer', 'Cashier', 'Payment Method', 'Subtotal', 'Discount', 'GST', 'Total Amount', 'Gross Profit'];

    const rows = data.rows.map(r => [
      `"${r.invoice_number}"`,
      `"${r.created_at}"`,
      `"${r.customer_name}"`,
      `"${r.cashier_name}"`,
      `"${r.payment_method}"`,
      r.subtotal.toFixed(2),
      r.discount_amount.toFixed(2),
      r.tax_amount.toFixed(2),
      r.total_amount.toFixed(2),
      (r.gross_profit || 0).toFixed(2)
    ]);

    return [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
  }

  generateInventoryCsv(): string {
    const data = this.reportRepo.getInventoryValuationReport();
    const headers = ['SKU', 'Product Name', 'Category', 'Stock Qty', 'Reorder Level', 'Unit', 'Cost Price (INR)', 'Selling Price (INR)', 'Cost Valuation (INR)', 'Retail Valuation (INR)', 'Status'];

    const rows = data.rows.map(r => [
      `"${r.sku}"`,
      `"${r.name}"`,
      `"${r.category}"`,
      r.stock,
      r.reorder_level,
      `"${r.unit}"`,
      r.cost_price.toFixed(2),
      r.selling_price.toFixed(2),
      r.total_cost_value.toFixed(2),
      r.total_retail_value.toFixed(2),
      `"${r.stock_status}"`
    ]);

    return [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
  }

  generateProfitabilityCsv(startDate?: string, endDate?: string): string {
    const data = this.reportRepo.getProfitabilityReport(startDate, endDate);
    const headers = ['Product Name', 'Category', 'Cost Price', 'Selling Price', 'Units Sold', 'Total Revenue', 'Total COGS', 'Gross Profit', 'Margin %'];

    const rows = data.rows.map(r => [
      `"${r.product_name}"`,
      `"${r.category}"`,
      r.cost_price.toFixed(2),
      r.selling_price.toFixed(2),
      r.units_sold,
      r.total_revenue.toFixed(2),
      r.total_cogs.toFixed(2),
      r.gross_profit.toFixed(2),
      `${r.margin_percent}%`
    ]);

    return [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
  }
}
