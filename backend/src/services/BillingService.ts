import crypto from 'crypto';
import { db } from '../db';
import { ProductRepository } from '../repositories/ProductRepository';
import { CustomerRepository } from '../repositories/CustomerRepository';
import { SaleRepository } from '../repositories/SaleRepository';
import { InventoryRepository } from '../repositories/InventoryRepository';
import { config } from '../config';
import { Sale } from '../types';

export class BillingService {
  private productRepo: ProductRepository;
  private customerRepo: CustomerRepository;
  private saleRepo: SaleRepository;
  private invRepo: InventoryRepository;

  constructor() {
    this.productRepo = new ProductRepository();
    this.customerRepo = new CustomerRepository();
    this.saleRepo = new SaleRepository();
    this.invRepo = new InventoryRepository();
  }

  async createBill(data: {
    customerId?: number | null;
    customer?: { name: string; phone?: string | null; email?: string | null } | null;
    items: Array<{ productId: number; quantity: number }>;
    discountRate?: number;
    taxRate?: number;
    paymentMethod: 'cash' | 'card' | 'upi' | 'other';
    cashierId?: number | null;
    notes?: string | null;
  }): Promise<Sale> {
    // 1. Validate items and stock before running transaction
    if (!data.items || data.items.length === 0) {
      throw new Error('Cart cannot be empty');
    }

    const receiptToken = crypto.randomBytes(16).toString('hex');

    // Execute billing atomically in a SQLite transaction
    const billingTx = db.transaction(() => {
      // Find or create customer if provided
      let customerId = data.customerId || null;
      if (!customerId && data.customer && data.customer.name) {
        let existingCustomer = null;
        if (data.customer.phone) {
          existingCustomer = this.customerRepo.findByPhone(data.customer.phone);
        }
        if (existingCustomer) {
          customerId = existingCustomer.id;
        } else {
          const newCust = this.customerRepo.create({
            name: data.customer.name,
            phone: data.customer.phone,
            email: data.customer.email
          });
          customerId = newCust.id;
        }
      }

      // 2. Validate all products and stock availability
      const validatedItems: Array<{
        productId: number;
        quantity: number;
        unitCostPrice: number;
        unitPrice: number;
        totalPrice: number;
        productName: string;
      }> = [];

      let subtotal = 0;

      for (const item of data.items) {
        const product = this.productRepo.findById(item.productId);
        if (!product) {
          throw new Error(`Product with ID ${item.productId} not found`);
        }

        if (product.stock < item.quantity) {
          throw new Error(
            `Insufficient stock for "${product.name}". Available: ${product.stock}, Requested: ${item.quantity}`
          );
        }

        const lineTotal = Math.round(product.selling_price * item.quantity * 100) / 100;
        subtotal += lineTotal;

        validatedItems.push({
          productId: product.id,
          quantity: item.quantity,
          unitCostPrice: product.cost_price,
          unitPrice: product.selling_price,
          totalPrice: lineTotal,
          productName: product.name
        });
      }

      // 3. Calculate taxes and discounts
      const discountRate = data.discountRate || 0;
      const discountAmount = Math.round(((subtotal * discountRate) / 100) * 100) / 100;
      const taxableAmount = subtotal - discountAmount;

      const taxRate = data.taxRate !== undefined ? data.taxRate : 12; // default 12% GST
      const taxAmount = Math.round(((taxableAmount * taxRate) / 100) * 100) / 100;
      const totalAmount = Math.round((taxableAmount + taxAmount) * 100) / 100;

      const invoiceNumber = this.saleRepo.getNextInvoiceNumber();

      // 4. Create Sale and SaleItems
      const createdSale = this.saleRepo.createSale(
        {
          invoiceNumber,
          customerId,
          subtotal,
          taxRate,
          taxAmount,
          discountRate,
          discountAmount,
          totalAmount,
          paymentMethod: data.paymentMethod,
          cashierId: data.cashierId,
          receiptToken,
          notes: data.notes
        },
        validatedItems
      );

      // 5. Update Inventory & Create Inventory Transactions for each item
      for (const item of validatedItems) {
        // Stock deduction (decreases stock; throws if stock would become negative)
        const newStock = this.productRepo.updateStock(item.productId, -item.quantity);

        // Transaction logging
        this.invRepo.logTransaction({
          productId: item.productId,
          type: 'SALE',
          quantityChange: -item.quantity,
          stockAfter: newStock,
          referenceId: invoiceNumber,
          reason: `Sale checkout - Invoice #${invoiceNumber}`,
          createdBy: data.cashierId
        });
      }

      return createdSale;
    });

    const sale = billingTx();
    const token = sale.receipt_token || receiptToken;
    const publicUrl = `${config.publicBaseUrl}/bill/${token}`;
    sale.receipt_token = token;
    sale.receipt_url = publicUrl;
    return sale;
  }

  async getSaleById(id: number): Promise<Sale> {
    const sale = this.saleRepo.findById(id);
    if (!sale) {
      throw new Error(`Sale with ID ${id} not found`);
    }
    if (sale.receipt_token) {
      const publicUrl = `${config.publicBaseUrl}/bill/${sale.receipt_token}`;
      sale.receipt_url = publicUrl;
    }
    return sale;
  }

  async getSaleByReceiptToken(token: string): Promise<Sale> {
    const sale = this.saleRepo.findByReceiptToken(token);
    if (!sale) {
      throw new Error('Digital bill not found or link has expired');
    }
    const publicUrl = `${config.publicBaseUrl}/bill/${sale.receipt_token}`;
    sale.receipt_url = publicUrl;
    return sale;
  }

  getSales(filters: {
    startDate?: string;
    endDate?: string;
    customerId?: number;
    limit?: number;
    offset?: number;
  }): Sale[] {
    return this.saleRepo.findAll(filters);
  }
}
