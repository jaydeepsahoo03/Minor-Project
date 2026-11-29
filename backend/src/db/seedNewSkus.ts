import { db } from './index';

export interface NewSkuItem {
  name: string;
  sku: string;
  barcode: string;
  category: string;
  cost: number;
  price: number;
  stock: number;
  reorder: number;
  unit: string;
}

export const NEW_70_SKUS: NewSkuItem[] = [
  // 1. Electronics (7 items)
  { name: 'Fast Charger 65W GaN Dual Port Type-C', sku: 'ELE-CHG-07', barcode: '8904007', category: 'Electronics', cost: 899.0, price: 1499.0, stock: 25, reorder: 8, unit: 'Piece' },
  { name: 'Bluetooth Wireless Neckband Earphones with Mic', sku: 'ELE-NCK-08', barcode: '8904008', category: 'Electronics', cost: 550.0, price: 999.0, stock: 18, reorder: 5, unit: 'Piece' },
  { name: 'High-Speed HDMI 2.1 Ultra 4K Cable 2m', sku: 'ELE-HDM-09', barcode: '8904009', category: 'Electronics', cost: 180.0, price: 349.0, stock: 30, reorder: 10, unit: 'Piece' },
  { name: 'Surge Protector 4-Socket Power Extension Board', sku: 'ELE-PWR-10', barcode: '8904010', category: 'Electronics', cost: 320.0, price: 599.0, stock: 22, reorder: 6, unit: 'Piece' },
  { name: 'Ergonomic Aluminum Portable Laptop Stand', sku: 'ELE-LPT-11', barcode: '8904011', category: 'Electronics', cost: 420.0, price: 799.0, stock: 15, reorder: 5, unit: 'Piece' },
  { name: 'Wireless Presentation Remote Clicker with Laser', sku: 'ELE-CLK-12', barcode: '8904012', category: 'Electronics', cost: 350.0, price: 649.0, stock: 4, reorder: 8, unit: 'Piece' }, // Low stock
  { name: 'Smart Wi-Fi LED Color Bulb 9W B22', sku: 'ELE-BLB-13', barcode: '8904013', category: 'Electronics', cost: 220.0, price: 399.0, stock: 35, reorder: 12, unit: 'Piece' },

  // 2. Grocery (8 items)
  { name: 'Fortune Sunlite Refined Sunflower Oil 1L Pouch', sku: 'GRO-SFO-08', barcode: '8901008', category: 'Grocery', cost: 115.0, price: 145.0, stock: 40, reorder: 15, unit: 'Pouch' },
  { name: 'Tata Salt Vacuum Evaporated Iodized 1kg', sku: 'GRO-SLT-09', barcode: '8901009', category: 'Grocery', cost: 18.0, price: 28.0, stock: 90, reorder: 30, unit: 'Pack' },
  { name: 'Aashirvaad Superior MP Shudh Chakki Atta 5kg', sku: 'GRO-ATT-10', barcode: '8901010', category: 'Grocery', cost: 210.0, price: 265.0, stock: 32, reorder: 10, unit: 'Bag' },
  { name: '24 Mantra Organic Unpolished Toor Dal 1kg', sku: 'GRO-DAL-11', barcode: '8901011', category: 'Grocery', cost: 140.0, price: 185.0, stock: 28, reorder: 10, unit: 'Pack' },
  { name: 'MDH Deggi Mirch Special Blend Spices 100g', sku: 'GRO-MAS-12', barcode: '8901012', category: 'Grocery', cost: 52.0, price: 75.0, stock: 50, reorder: 15, unit: 'Box' },
  { name: 'Everest Turmeric Haldi Powder 200g', sku: 'GRO-HLD-13', barcode: '8901013', category: 'Grocery', cost: 45.0, price: 68.0, stock: 45, reorder: 15, unit: 'Pack' },
  { name: 'Madhur Pure & Hygienic Refined Sugar 1kg', sku: 'GRO-SGR-14', barcode: '8901014', category: 'Grocery', cost: 42.0, price: 58.0, stock: 60, reorder: 20, unit: 'Pack' },

  // 3. Beverages (7 items)
  { name: 'Brooke Bond Red Label Natural Care Tea 500g', sku: 'BEV-TEA-01', barcode: '8902006', category: 'Beverages', cost: 240.0, price: 310.0, stock: 35, reorder: 12, unit: 'Pack' },
  { name: 'Nescafe Classic Pure Instant Coffee Jar 100g', sku: 'BEV-COF-02', barcode: '8902007', category: 'Beverages', cost: 230.0, price: 315.0, stock: 26, reorder: 10, unit: 'Jar' },
  { name: 'Real Fruit Power Mixed Fruit Juice 1L Tetra', sku: 'BEV-JUC-03', barcode: '8902008', category: 'Beverages', cost: 85.0, price: 120.0, stock: 38, reorder: 15, unit: 'Tetra Pack' },
  { name: 'Paper Boat Aamras Mango Drink 250ml', sku: 'BEV-MNG-04', barcode: '8902009', category: 'Beverages', cost: 22.0, price: 35.0, stock: 55, reorder: 20, unit: 'Pouch' },
  { name: 'Tata Gluco Plus Glucose Instant Energy Drink 200ml', sku: 'BEV-ENG-05', barcode: '8902010', category: 'Beverages', cost: 12.0, price: 20.0, stock: 65, reorder: 25, unit: 'Cup' },
  { name: 'Hamdard Rooh Afza Sharbat Herbal Syrup 750ml', sku: 'BEV-ROH-06', barcode: '8902011', category: 'Beverages', cost: 130.0, price: 180.0, stock: 19, reorder: 8, unit: 'Bottle' },
  { name: 'Organic India Tulsi Green Tea Classical 25 Bags', sku: 'BEV-GRN-07', barcode: '8902012', category: 'Beverages', cost: 150.0, price: 220.0, stock: 24, reorder: 10, unit: 'Box' },

  // 4. Personal Care (8 items)
  { name: 'Dettol Original Germ Protection Handwash Refill 750ml', sku: 'PER-HND-05', barcode: '8905005', category: 'Personal Care', cost: 105.0, price: 149.0, stock: 40, reorder: 15, unit: 'Pouch' },
  { name: 'Colgate MaxFresh Spicy Fresh Toothpaste 150g', sku: 'PER-PST-06', barcode: '8905006', category: 'Personal Care', cost: 80.0, price: 115.0, stock: 50, reorder: 18, unit: 'Tube' },
  { name: 'Dove Deep Moisture Nourishing Body Wash 250ml', sku: 'PER-BOD-07', barcode: '8905007', category: 'Personal Care', cost: 160.0, price: 245.0, stock: 20, reorder: 8, unit: 'Bottle' },
  { name: 'Nivea Soft Light Vitamin E Moisturizer Cream 200ml', sku: 'PER-CRM-08', barcode: '8905008', category: 'Personal Care', cost: 195.0, price: 290.0, stock: 25, reorder: 10, unit: 'Tub' },
  { name: 'Parachute 100% Pure Coconut Hair Oil 500ml', sku: 'PER-OIL-09', barcode: '8905009', category: 'Personal Care', cost: 140.0, price: 195.0, stock: 35, reorder: 12, unit: 'Bottle' },
  { name: 'Head & Shoulders Smooth & Silky Anti-Dandruff Shampoo 340ml', sku: 'PER-SHM-10', barcode: '8905010', category: 'Personal Care', cost: 220.0, price: 325.0, stock: 22, reorder: 8, unit: 'Bottle' },
  { name: 'Gillette Mach3 Turbo Shaving Razor Handle with 2 Blades', sku: 'PER-RZR-11', barcode: '8905011', category: 'Personal Care', cost: 270.0, price: 399.0, stock: 15, reorder: 5, unit: 'Pack' },

  // 5. Home & Kitchen (7 items)
  { name: 'Milton Thermosteel Flip Lid Insulated Water Flask 1000ml', sku: 'HOM-FLK-01', barcode: '8906001', category: 'Home & Kitchen', cost: 680.0, price: 995.0, stock: 16, reorder: 5, unit: 'Piece' },
  { name: 'Prestige Omega Deluxe Granite Induction Base Fry Pan 240mm', sku: 'HOM-PAN-02', barcode: '8906002', category: 'Home & Kitchen', cost: 750.0, price: 1150.0, stock: 12, reorder: 4, unit: 'Piece' },
  { name: 'Cello Checkers Airtight Food Storage Container Set of 6', sku: 'HOM-CNT-03', barcode: '8906003', category: 'Home & Kitchen', cost: 260.0, price: 420.0, stock: 20, reorder: 8, unit: 'Set' },
  { name: 'Pigeon Stainless Steel Ergonomic Kitchen Knife Set 3-Piece', sku: 'HOM-KNF-04', barcode: '8906004', category: 'Home & Kitchen', cost: 180.0, price: 299.0, stock: 25, reorder: 10, unit: 'Set' },
  { name: 'Scotch-Brite Cellulose Sponge Wipe (Pack of 3)', sku: 'HOM-WIP-05', barcode: '8906005', category: 'Home & Kitchen', cost: 110.0, price: 165.0, stock: 45, reorder: 15, unit: 'Pack' },
  { name: 'Borosil Vision Classic Glass Tumbler Set of 6 (295ml)', sku: 'HOM-GLS-06', barcode: '8906006', category: 'Home & Kitchen', cost: 310.0, price: 475.0, stock: 14, reorder: 5, unit: 'Set' },
  { name: 'Wonderchef Nutri-Blend Compact Mixer Grinder 400W', sku: 'HOM-MIX-07', barcode: '8906007', category: 'Home & Kitchen', cost: 1850.0, price: 2699.0, stock: 6, reorder: 3, unit: 'Piece' },

  // 6. Clothing (7 items)
  { name: 'Premium 100% Combed Cotton Crew Neck T-Shirt Black L', sku: 'CLO-TSH-01', barcode: '8907001', category: 'Clothing', cost: 290.0, price: 599.0, stock: 24, reorder: 8, unit: 'Piece' },
  { name: 'Classic Indigo Denim Jeans Slim Stretch Fit 32', sku: 'CLO-JNS-02', barcode: '8907002', category: 'Clothing', cost: 650.0, price: 1299.0, stock: 15, reorder: 5, unit: 'Piece' },
  { name: 'Formal Cotton Oxford Button Down Shirt Sky Blue 40', sku: 'CLO-SHT-03', barcode: '8907003', category: 'Clothing', cost: 520.0, price: 999.0, stock: 18, reorder: 6, unit: 'Piece' },
  { name: 'Ankle Length Bamboo Odor Resistant Sports Socks (Pack of 3)', sku: 'CLO-SCK-04', barcode: '8907004', category: 'Clothing', cost: 120.0, price: 249.0, stock: 40, reorder: 15, unit: 'Pack' },
  { name: 'Breathable Quick-Dry Athletic Track Pants Navy M', sku: 'CLO-TRK-05', barcode: '8907005', category: 'Clothing', cost: 380.0, price: 749.0, stock: 14, reorder: 5, unit: 'Piece' },
  { name: 'Super Absorbent 100% Cotton Bath Towel 70x140cm', sku: 'CLO-TWL-06', barcode: '8907006', category: 'Clothing', cost: 220.0, price: 399.0, stock: 28, reorder: 10, unit: 'Piece' },
  { name: 'Reversible Genuine Leather Formal Pin-Buckle Belt Black/Tan', sku: 'CLO-BLT-07', barcode: '8907007', category: 'Clothing', cost: 260.0, price: 499.0, stock: 4, reorder: 8, unit: 'Piece' }, // Low stock

  // 7. Stationery (7 items)
  { name: 'Classmate Pulse Spiral Bound Notebook Ruled 300 Pages', sku: 'STA-SPR-06', barcode: '8903006', category: 'Stationery', cost: 105.0, price: 160.0, stock: 50, reorder: 20, unit: 'Piece' },
  { name: 'Camlin Artist Acrylic Colour Kit 12 Vibrant Shades', sku: 'STA-CLR-07', barcode: '8903007', category: 'Stationery', cost: 160.0, price: 240.0, stock: 22, reorder: 8, unit: 'Box' },
  { name: 'Hauser XO Fine 0.6mm Ballpoint Pen Blue (Pack of 20)', sku: 'STA-HSR-08', barcode: '8903008', category: 'Stationery', cost: 130.0, price: 200.0, stock: 35, reorder: 12, unit: 'Jar' },
  { name: 'Casio FX-82MS 2nd Edition Non-Programmable Scientific Calculator', sku: 'STA-CAL-09', barcode: '8903009', category: 'Stationery', cost: 420.0, price: 595.0, stock: 12, reorder: 4, unit: 'Piece' },
  { name: 'Kangaro All-Steel Heavy Duty Desk Stapler with 1000 Staples', sku: 'STA-STP-10', barcode: '8903010', category: 'Stationery', cost: 95.0, price: 150.0, stock: 26, reorder: 10, unit: 'Pack' },
  { name: 'Scotch Magic Invisible Matte Tape with Refill Dispenser', sku: 'STA-TAP-11', barcode: '8903011', category: 'Stationery', cost: 85.0, price: 135.0, stock: 38, reorder: 15, unit: 'Piece' },
  { name: 'Faber-Castell Textliner Chisel Tip Fluorescent Highlighter (5 Colors)', sku: 'STA-HLT-12', barcode: '8903012', category: 'Stationery', cost: 90.0, price: 145.0, stock: 3, reorder: 10, unit: 'Pack' }, // Low stock

  // 8. Health & Wellness (7 items)
  { name: 'Dabur Chyawanprash 2X Immunity Booster Ayurvedic 1kg', sku: 'HLT-CHW-01', barcode: '8908001', category: 'Health & Wellness', cost: 310.0, price: 425.0, stock: 25, reorder: 8, unit: 'Jar' },
  { name: 'Revital H Daily Health Supplement with Ginseng 60 Capsules', sku: 'HLT-RVT-02', barcode: '8908002', category: 'Health & Wellness', cost: 380.0, price: 520.0, stock: 18, reorder: 6, unit: 'Bottle' },
  { name: 'Himalaya Liv.52 Herbal Liver Care Protection 100 Tablets', sku: 'HLT-LIV-03', barcode: '8908003', category: 'Health & Wellness', cost: 125.0, price: 180.0, stock: 30, reorder: 10, unit: 'Bottle' },
  { name: 'D-Vebol Vitamin D3 60K IU Oral Solution (Pack of 4 Shots)', sku: 'HLT-VD3-04', barcode: '8908004', category: 'Health & Wellness', cost: 110.0, price: 160.0, stock: 40, reorder: 15, unit: 'Pack' },
  { name: 'Dr. Morepen GlucoOne Blood Glucose Monitoring Device BG-03', sku: 'HLT-GLU-05', barcode: '8908005', category: 'Health & Wellness', cost: 580.0, price: 849.0, stock: 10, reorder: 4, unit: 'Kit' },
  { name: 'Moov Fast Pain Relief Specialist Spray 80g', sku: 'HLT-MOV-06', barcode: '8908006', category: 'Health & Wellness', cost: 130.0, price: 190.0, stock: 32, reorder: 12, unit: 'Can' },
  { name: 'Omron Smart Digital Blood Pressure Upper Arm Monitor HEM-7120', sku: 'HLT-BPM-07', barcode: '8908007', category: 'Health & Wellness', cost: 1650.0, price: 2350.0, stock: 3, reorder: 5, unit: 'Piece' }, // Low stock

  // 9. Household Essentials (7 items)
  { name: 'Surf Excel Easy Wash Detergent Powder 1kg Pouch', sku: 'HSE-DTG-01', barcode: '8909001', category: 'Household Essentials', cost: 105.0, price: 140.0, stock: 55, reorder: 20, unit: 'Pouch' },
  { name: 'Vim Lemon Dishwash Concentrated Liquid Gel 750ml Bottle', sku: 'HSE-VIM-02', barcode: '8909002', category: 'Household Essentials', cost: 115.0, price: 165.0, stock: 42, reorder: 15, unit: 'Bottle' },
  { name: 'Harpic Power Plus 10X Toilet Bowl Disinfectant Cleaner 1L', sku: 'HSE-HRP-03', barcode: '8909003', category: 'Household Essentials', cost: 145.0, price: 210.0, stock: 36, reorder: 12, unit: 'Bottle' },
  { name: 'Lizol Floral Disinfectant Surface & Floor Cleaner 2L', sku: 'HSE-LZL-04', barcode: '8909004', category: 'Household Essentials', cost: 280.0, price: 395.0, stock: 20, reorder: 8, unit: 'Bottle' },
  { name: 'Godrej aer Pocket Bathroom Air Freshener Gel Violet Valley', sku: 'HSE-AER-05', barcode: '8909005', category: 'Household Essentials', cost: 45.0, price: 65.0, stock: 48, reorder: 20, unit: 'Pack' },
  { name: 'Goodknight Gold Flash Fast Action Liquid Mosquito Refill (Pack of 2)', sku: 'HSE-MOS-06', barcode: '8909006', category: 'Household Essentials', cost: 72.0, price: 105.0, stock: 40, reorder: 15, unit: 'Pack' },
  { name: 'Colin Glass and Household Multi-Surface Cleaner Trigger Spray 500ml', sku: 'HSE-CLN-07', barcode: '8909007', category: 'Household Essentials', cost: 78.0, price: 115.0, stock: 5, reorder: 12, unit: 'Bottle' }, // Low stock

  // 10. Snacks and Packaged Foods (7 items)
  { name: 'Haldirams Nagpur Aloo Bhujia Spicy Crunchy Sev 400g', sku: 'SNA-BHJ-06', barcode: '8902013', category: 'Snacks & Beverages', cost: 95.0, price: 140.0, stock: 45, reorder: 15, unit: 'Pack' },
  { name: 'Maggi 2-Minute Special Masala Instant Noodles (Pack of 12)', sku: 'SNA-MAG-07', barcode: '8902014', category: 'Snacks & Beverages', cost: 140.0, price: 180.0, stock: 50, reorder: 20, unit: 'Pack' },
  { name: 'Britannia Good Day Rich Cashew & Butter Cookies Value Pack 600g', sku: 'SNA-GDY-08', barcode: '8902015', category: 'Snacks & Beverages', cost: 90.0, price: 130.0, stock: 40, reorder: 15, unit: 'Pack' },
  { name: 'Cadbury Dairy Milk Silk Roasted Whole Almond Chocolate Bar 143g', sku: 'SNA-SLK-09', barcode: '8902016', category: 'Snacks & Beverages', cost: 135.0, price: 185.0, stock: 28, reorder: 10, unit: 'Bar' },
  { name: 'Kelloggs Corn Flakes High Protein Original Breakfast Cereal 875g', sku: 'SNA-CRN-10', barcode: '8902017', category: 'Snacks & Beverages', cost: 260.0, price: 360.0, stock: 18, reorder: 6, unit: 'Box' },
  { name: 'Sunfeast Dark Fantasy Choco Fills Crunchy Biscuits 300g', sku: 'SNA-DKF-11', barcode: '8902018', category: 'Snacks & Beverages', cost: 110.0, price: 160.0, stock: 35, reorder: 12, unit: 'Pack' },
  { name: 'Act II Golden Sizzle Classic Butter Microwave Popcorn 150g', sku: 'SNA-POP-12', barcode: '8902019', category: 'Snacks & Beverages', cost: 40.0, price: 60.0, stock: 4, reorder: 10, unit: 'Pack' } // Low stock
];

export function ensureAll70Skus(): { addedCount: number; totalProducts: number } {
  const checkStmt = db.prepare('SELECT id FROM products WHERE sku = ?');
  const insertStmt = db.prepare(`
    INSERT INTO products (name, sku, barcode, category, cost_price, selling_price, stock, reorder_level, unit)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertInvTx = db.prepare(`
    INSERT INTO inventory_transactions (product_id, type, quantity_change, stock_after, reference_id, reason, created_by, created_at)
    VALUES (?, 'RESTOCK', ?, ?, 'INITIAL-EXPANSION-SKU', 'Product Catalog Expansion (70 SKUs)', 1, datetime('now', '-10 days'))
  `);

  let added = 0;

  for (const item of NEW_70_SKUS) {
    const existing = checkStmt.get(item.sku);
    if (!existing) {
      const res = insertStmt.run(
        item.name,
        item.sku,
        item.barcode,
        item.category,
        item.cost,
        item.price,
        item.stock,
        item.reorder,
        item.unit
      );
      const newId = Number(res.lastInsertRowid);
      insertInvTx.run(newId, item.stock, item.stock);
      added++;
    }
  }

  const total = (db.prepare('SELECT COUNT(*) as count FROM products WHERE is_active = 1').get() as { count: number }).count;
  if (added > 0) {
    console.log(`[InsightCart Catalog] Added ${added} new unique SKUs. Total catalog count: ${total}.`);
  }
  return { addedCount: added, totalProducts: total };
}
