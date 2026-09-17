import { ProductRepository } from '../repositories/ProductRepository';
import { Product } from '../types';

export class ProductService {
  private productRepo: ProductRepository;

  constructor() {
    this.productRepo = new ProductRepository();
  }

  getAllProducts(filters: { search?: string; category?: string; status?: string } = {}): Product[] {
    return this.productRepo.findAll(filters);
  }

  getProductById(id: number): Product {
    const product = this.productRepo.findById(id);
    if (!product) {
      throw new Error(`Product with ID ${id} not found`);
    }
    return product;
  }

  createProduct(data: {
    name: string;
    sku: string;
    barcode?: string | null;
    category: string;
    costPrice: number;
    sellingPrice: number;
    stock: number;
    reorderLevel: number;
    unit?: string;
  }): Product {
    const existingSku = this.productRepo.findBySku(data.sku);
    if (existingSku) {
      throw new Error(`Product with SKU '${data.sku}' already exists`);
    }

    return this.productRepo.create({
      name: data.name,
      sku: data.sku,
      barcode: data.barcode,
      category: data.category,
      cost_price: data.costPrice,
      selling_price: data.sellingPrice,
      stock: data.stock,
      reorder_level: data.reorderLevel,
      unit: data.unit || 'Unit'
    });
  }

  updateProduct(id: number, data: Partial<{
    name: string;
    sku: string;
    barcode: string | null;
    category: string;
    costPrice: number;
    sellingPrice: number;
    stock: number;
    reorderLevel: number;
    unit: string;
  }>): Product {
    const existing = this.productRepo.findById(id);
    if (!existing) {
      throw new Error(`Product with ID ${id} not found`);
    }

    if (data.sku && data.sku !== existing.sku) {
      const existingSku = this.productRepo.findBySku(data.sku);
      if (existingSku) {
        throw new Error(`Product with SKU '${data.sku}' already exists`);
      }
    }

    const updated = this.productRepo.update(id, {
      name: data.name,
      sku: data.sku,
      barcode: data.barcode,
      category: data.category,
      cost_price: data.costPrice,
      selling_price: data.sellingPrice,
      stock: data.stock,
      reorder_level: data.reorderLevel,
      unit: data.unit
    });

    return updated!;
  }

  deleteProduct(id: number): boolean {
    const existing = this.productRepo.findById(id);
    if (!existing) {
      throw new Error(`Product with ID ${id} not found`);
    }
    return this.productRepo.delete(id);
  }

  getCategories(): string[] {
    return this.productRepo.getCategories();
  }
}
