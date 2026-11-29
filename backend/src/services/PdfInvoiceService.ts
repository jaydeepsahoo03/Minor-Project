import PDFDocument from 'pdfkit';
import { Sale } from '../types';
import { config } from '../config';

export class PdfInvoiceService {
  async generateInvoicePdf(sale: Sale, writeStream: NodeJS.WritableStream): Promise<void> {
    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    doc.pipe(writeStream);

    // Primary Colors
    const primaryColor = '#0f172a';
    const secondaryColor = '#475569';
    const accentColor = '#059669'; // Emerald

    // Header / Brand
    doc
      .fillColor(primaryColor)
      .fontSize(22)
      .font('Helvetica-Bold')
      .text('InsightCart Store', 40, 40)
      .fontSize(10)
      .font('Helvetica')
      .fillColor(secondaryColor)
      .text('Smart Retail & Sales Intelligence System', 40, 68)
      .text('124 Commercial Plaza, Market District', 40, 82)
      .text('GSTIN: 27AABCR1234F1Z8 | Phone: +91 98200 12345', 40, 96);

    // Invoice badge / details (Right aligned)
    doc
      .fillColor(accentColor)
      .fontSize(20)
      .font('Helvetica-Bold')
      .text('TAX INVOICE', 350, 40, { align: 'right' })
      .fillColor(secondaryColor)
      .fontSize(10)
      .font('Helvetica')
      .text(`Invoice No: ${sale.invoice_number}`, 350, 68, { align: 'right' })
      .text(`Date: ${new Date(sale.created_at).toLocaleString()}`, 350, 82, { align: 'right' })
      .text(`Payment: ${sale.payment_method.toUpperCase()}`, 350, 96, { align: 'right' });

    doc.moveTo(40, 115).lineTo(555, 115).strokeColor('#e2e8f0').stroke();

    // Customer / Cashier section
    let y = 125;
    doc
      .fontSize(10)
      .font('Helvetica-Bold')
      .fillColor(primaryColor)
      .text('Billed To:', 40, y);

    doc
      .font('Helvetica')
      .fillColor(secondaryColor)
      .text(sale.customer_name || 'Walk-in Customer', 40, y + 14)
      .text(sale.customer_phone ? `Phone: ${sale.customer_phone}` : '', 40, y + 28);

    doc
      .font('Helvetica-Bold')
      .fillColor(primaryColor)
      .text('Served By:', 380, y)
      .font('Helvetica')
      .fillColor(secondaryColor)
      .text(sale.cashier_name || 'Counter Staff', 380, y + 14);

    y += 50;

    // Table Header
    doc
      .rect(40, y, 515, 24)
      .fill('#f1f5f9');

    doc
      .fontSize(9)
      .font('Helvetica-Bold')
      .fillColor(primaryColor)
      .text('#', 48, y + 7)
      .text('Item Description', 75, y + 7)
      .text('SKU', 290, y + 7)
      .text('Qty', 370, y + 7, { width: 40, align: 'right' })
      .text('Rate (₹)', 425, y + 7, { width: 55, align: 'right' })
      .text('Amount (₹)', 490, y + 7, { width: 55, align: 'right' });

    y += 28;

    // Table rows
    const items = sale.items || [];
    items.forEach((item, index) => {
      // Row alternating highlight
      if (index % 2 === 1) {
        doc.rect(40, y - 4, 515, 20).fill('#f8fafc');
      }

      doc
        .fontSize(9)
        .font('Helvetica')
        .fillColor(secondaryColor)
        .text(`${index + 1}`, 48, y)
        .text(item.product_name || `Product #${item.product_id}`, 75, y, { width: 205, ellipsis: true })
        .text(item.product_sku || '-', 290, y)
        .text(`${item.quantity}`, 370, y, { width: 40, align: 'right' })
        .text(item.unit_price.toFixed(2), 425, y, { width: 55, align: 'right' })
        .text(item.total_price.toFixed(2), 490, y, { width: 55, align: 'right' });

      y += 20;
    });

    doc.moveTo(40, y).lineTo(555, y).strokeColor('#cbd5e1').stroke();
    y += 15;

    // Summary calculations (Right column)
    const rightColLabel = 360;
    const rightColVal = 460;
    const rightColWidth = 90;

    doc
      .fontSize(10)
      .font('Helvetica')
      .fillColor(secondaryColor)
      .text('Subtotal:', rightColLabel, y)
      .text(`₹${sale.subtotal.toFixed(2)}`, rightColVal, y, { width: rightColWidth, align: 'right' });
    y += 16;

    if (sale.discount_amount > 0) {
      doc
        .text(`Discount (${sale.discount_rate}%):`, rightColLabel, y)
        .text(`- ₹${sale.discount_amount.toFixed(2)}`, rightColVal, y, { width: rightColWidth, align: 'right' });
      y += 16;
    }

    if (sale.tax_amount > 0) {
      doc
        .text(`GST (${sale.tax_rate}%):`, rightColLabel, y)
        .text(`₹${sale.tax_amount.toFixed(2)}`, rightColVal, y, { width: rightColWidth, align: 'right' });
      y += 16;
    }

    doc.moveTo(350, y).lineTo(555, y).strokeColor('#e2e8f0').stroke();
    y += 6;

    // Grand Total Box
    doc
      .rect(340, y, 215, 30)
      .fill(accentColor);

    doc
      .fontSize(12)
      .font('Helvetica-Bold')
      .fillColor('#ffffff')
      .text('Total Payable:', 350, y + 8)
      .text(`₹${sale.total_amount.toFixed(2)}`, 450, y + 8, { width: 95, align: 'right' });

    y += 50;

    // Notes & Terms
    if (sale.notes) {
      doc
        .fontSize(9)
        .font('Helvetica-Bold')
        .fillColor(primaryColor)
        .text('Notes:', 40, y)
        .font('Helvetica')
        .fillColor(secondaryColor)
        .text(sale.notes, 40, y + 12);
      y += 30;
    }

    // Terms & Footer
    y = Math.max(y, 620);
    doc
      .fontSize(8)
      .font('Helvetica')
      .fillColor('#94a3b8')
      .text('Terms & Conditions:', 40, y)
      .text('1. Goods once sold can be exchanged within 7 days with original invoice.', 40, y + 11)
      .text('2. Computer-generated tax invoice. No signature required.', 40, y + 22)
      .fontSize(9)
      .font('Helvetica-Bold')
      .fillColor(accentColor)
      .text('Thank you for shopping with InsightCart!', 40, y + 42, { align: 'center', width: 515 });

    doc.end();
  }
}
