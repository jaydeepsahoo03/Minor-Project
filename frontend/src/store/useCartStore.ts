import { create } from 'zustand';
import { Product, CartItem } from '../types';

interface CartState {
  items: CartItem[];
  discountRate: number;
  taxRate: number;
  paymentMethod: 'cash' | 'card' | 'upi' | 'other';
  customer: {
    name: string;
    phone: string;
    email: string;
  };
  notes: string;

  addItem: (product: Product, quantity?: number) => void;
  updateQuantity: (productId: number, quantity: number) => void;
  removeItem: (productId: number) => void;
  clearCart: () => void;
  setDiscountRate: (rate: number) => void;
  setTaxRate: (rate: number) => void;
  setPaymentMethod: (method: 'cash' | 'card' | 'upi' | 'other') => void;
  setCustomer: (customer: { name: string; phone: string; email: string }) => void;
  setNotes: (notes: string) => void;

  getSubtotal: () => number;
  getDiscountAmount: () => number;
  getTaxAmount: () => number;
  getTotalAmount: () => number;
  getItemCount: () => number;
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  discountRate: 0,
  taxRate: 12, // 12% default GST
  paymentMethod: 'cash',
  customer: {
    name: '',
    phone: '',
    email: ''
  },
  notes: '',

  addItem: (product, quantity = 1) => {
    const { items } = get();
    const existingIndex = items.findIndex(i => i.product.id === product.id);

    if (existingIndex > -1) {
      const currentQty = items[existingIndex].quantity;
      const newQty = currentQty + quantity;
      if (newQty > product.stock) {
        throw new Error(`Cannot add more than available stock (${product.stock})`);
      }
      const updated = [...items];
      updated[existingIndex].quantity = newQty;
      set({ items: updated });
    } else {
      if (quantity > product.stock) {
        throw new Error(`Cannot add more than available stock (${product.stock})`);
      }
      set({ items: [...items, { product, quantity }] });
    }
  },

  updateQuantity: (productId, quantity) => {
    const { items } = get();
    if (quantity <= 0) {
      set({ items: items.filter(i => i.product.id !== productId) });
      return;
    }

    const item = items.find(i => i.product.id === productId);
    if (item && quantity > item.product.stock) {
      throw new Error(`Cannot select more than available stock (${item.product.stock})`);
    }

    set({
      items: items.map(i => i.product.id === productId ? { ...i, quantity } : i)
    });
  },

  removeItem: (productId) => {
    set({ items: get().items.filter(i => i.product.id !== productId) });
  },

  clearCart: () => {
    set({
      items: [],
      discountRate: 0,
      customer: { name: '', phone: '', email: '' },
      notes: ''
    });
  },

  setDiscountRate: (discountRate) => set({ discountRate: Math.max(0, Math.min(100, discountRate)) }),
  setTaxRate: (taxRate) => set({ taxRate: Math.max(0, Math.min(100, taxRate)) }),
  setPaymentMethod: (paymentMethod) => set({ paymentMethod }),
  setCustomer: (customer) => set({ customer }),
  setNotes: (notes) => set({ notes }),

  getSubtotal: () => {
    return Math.round(get().items.reduce((sum, item) => sum + (item.product.selling_price * item.quantity), 0) * 100) / 100;
  },

  getDiscountAmount: () => {
    const subtotal = get().getSubtotal();
    return Math.round(((subtotal * get().discountRate) / 100) * 100) / 100;
  },

  getTaxAmount: () => {
    const subtotal = get().getSubtotal();
    const discount = get().getDiscountAmount();
    const taxable = subtotal - discount;
    return Math.round(((taxable * get().taxRate) / 100) * 100) / 100;
  },

  getTotalAmount: () => {
    const subtotal = get().getSubtotal();
    const discount = get().getDiscountAmount();
    const tax = get().getTaxAmount();
    return Math.round((subtotal - discount + tax) * 100) / 100;
  },

  getItemCount: () => {
    return get().items.reduce((sum, item) => sum + item.quantity, 0);
  }
}));
