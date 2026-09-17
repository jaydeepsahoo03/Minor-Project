import { z } from 'zod';

export const LoginSchema = z.object({
  username: z.string().min(1, 'Username is required').trim(),
  password: z.string().min(1, 'Password is required')
});

export const CreateProductSchema = z.object({
  name: z.string().min(1, 'Product name is required').trim(),
  sku: z.string().min(1, 'SKU is required').trim(),
  barcode: z.string().optional().nullable(),
  category: z.string().min(1, 'Category is required').trim(),
  costPrice: z.coerce.number().min(0, 'Cost price must be >= 0'),
  sellingPrice: z.coerce.number().min(0, 'Selling price must be >= 0'),
  stock: z.coerce.number().int().min(0, 'Stock cannot be negative').default(0),
  reorderLevel: z.coerce.number().int().min(0, 'Reorder level cannot be negative').default(10),
  unit: z.string().default('Unit')
});

export const UpdateProductSchema = CreateProductSchema.partial();

export const StockAdjustmentSchema = z.object({
  productId: z.number().int().positive('Valid product ID is required'),
  type: z.enum(['RESTOCK', 'DAMAGE', 'ADJUSTMENT', 'RETURN']),
  quantityChange: z.number().int().refine(val => val !== 0, 'Quantity change cannot be zero'),
  reason: z.string().min(1, 'Reason is required').trim()
});

export const CartItemSchema = z.object({
  productId: z.number().int().positive(),
  quantity: z.number().int().positive('Quantity must be greater than zero')
});

export const CreateSaleSchema = z.object({
  customerId: z.number().int().positive().optional().nullable(),
  customer: z.object({
    name: z.string().min(1, 'Customer name is required').trim(),
    phone: z
      .string()
      .optional()
      .nullable()
      .transform((val) => (val && val.trim() !== '' ? val.trim() : null)),
    email: z
      .string()
      .optional()
      .nullable()
      .refine(
        (val) => !val || val.trim() === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim()),
        { message: 'Invalid email address format' }
      )
      .transform((val) => (val && val.trim() !== '' ? val.trim() : null))
  }).optional().nullable(),
  items: z.array(CartItemSchema).min(1, 'At least one item is required in cart'),
  discountRate: z.coerce.number().min(0).max(100).default(0),
  taxRate: z.coerce.number().min(0).max(100).default(0),
  paymentMethod: z.enum(['cash', 'card', 'upi', 'other']).default('cash'),
  notes: z.string().optional().nullable()
});

export const DateRangeSchema = z.object({
  startDate: z.string().optional(),
  endDate: z.string().optional()
});
