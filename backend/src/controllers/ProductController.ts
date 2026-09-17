import { Request, Response } from 'express';
import { ProductService } from '../services/ProductService';

export class ProductController {
  private productService: ProductService;

  constructor() {
    this.productService = new ProductService();
  }

  getAll = async (req: Request, res: Response): Promise<void> => {
    try {
      const { search, category, status } = req.query as { search?: string; category?: string; status?: string };
      const products = this.productService.getAllProducts({ search, category, status });
      res.json({ success: true, count: products.length, products });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    try {
      const id = parseInt(req.params.id, 10);
      const product = this.productService.getProductById(id);
      res.json({ success: true, product });
    } catch (error: any) {
      res.status(404).json({ success: false, error: error.message });
    }
  };

  create = async (req: Request, res: Response): Promise<void> => {
    try {
      const product = this.productService.createProduct(req.body);
      res.status(201).json({ success: true, product });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  };

  update = async (req: Request, res: Response): Promise<void> => {
    try {
      const id = parseInt(req.params.id, 10);
      const product = this.productService.updateProduct(id, req.body);
      res.json({ success: true, product });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  };

  delete = async (req: Request, res: Response): Promise<void> => {
    try {
      const id = parseInt(req.params.id, 10);
      this.productService.deleteProduct(id);
      res.json({ success: true, message: 'Product deleted successfully' });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  };

  getCategories = async (_req: Request, res: Response): Promise<void> => {
    try {
      const categories = this.productService.getCategories();
      res.json({ success: true, categories });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };
}
