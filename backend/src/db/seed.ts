import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { db } from './index';
import { initializeDatabase } from './init';
import { NEW_70_SKUS } from './seedNewSkus';

export async function seedDatabase(): Promise<void> {
  console.log('Starting InsightCart database initialization & seeding...');
  initializeDatabase();

  // Begin transaction
  const seedTx = db.transaction(() => {
    // Clear existing data cleanly in correct order of FK dependencies
    db.prepare('DELETE FROM inventory_transactions').run();
    db.prepare('DELETE FROM sale_items').run();
    db.prepare('DELETE FROM sales').run();
    db.prepare('DELETE FROM customers').run();
    db.prepare('DELETE FROM products').run();
    db.prepare('DELETE FROM users').run();

    // Reset sqlite sequence
    try {
      db.prepare("DELETE FROM sqlite_sequence WHERE name IN ('users', 'products', 'customers', 'sales', 'sale_items', 'inventory_transactions')").run();
    } catch {
      // Ignored if sqlite_sequence doesn't exist yet
    }

    console.log('Inserting default users...');
    const salt = bcrypt.genSaltSync(10);
    const adminPass = bcrypt.hashSync('admin123', salt);
    const managerPass = bcrypt.hashSync('manager123', salt);
    const cashierPass = bcrypt.hashSync('cashier123', salt);

    const insertUser = db.prepare(`
      INSERT INTO users (username, password_hash, full_name, role, email, phone)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    insertUser.run('admin', adminPass, 'System Administrator', 'admin', 'admin@insightcart.local', '+91 98765 43210');
    insertUser.run('manager', managerPass, 'Store Operations Manager', 'manager', 'manager@insightcart.local', '+91 98765 43211');
    insertUser.run('cashier', cashierPass, 'Front Desk Cashier', 'cashier', 'cashier@insightcart.local', '+91 98765 43212');

    console.log('Inserting sample customers...');
    const insertCustomer = db.prepare(`
      INSERT INTO customers (name, phone, email)
      VALUES (?, ?, ?)
    `);

    const customers = [
      ['Aarav Sharma', '9820123456', 'aarav.sharma@example.com'],
      ['Priya Patel', '9819234567', 'priya.patel@example.com'],
      ['Rahul Verma', '9769345678', 'rahul.verma@example.com'],
      ['Ananya Iyer', '9821456789', 'ananya.iyer@example.com'],
      ['Vikram Singh', '9833567890', 'vikram.singh@example.com'],
      ['Neha Gupta', '9811678901', 'neha.gupta@example.com'],
      ['Rohan Mehta', '9822789012', 'rohan.mehta@example.com'],
      ['Walk-in Retail Customer', '9000000000', 'walkin@retailiq.local']
    ];

    customers.forEach(([name, phone, email]) => {
      insertCustomer.run(name, phone, email);
    });

    console.log('Inserting diverse product catalog...');
    const insertProduct = db.prepare(`
      INSERT INTO products (name, sku, barcode, category, cost_price, selling_price, stock, reorder_level, unit)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    // Diverse catalog:
    // Fast moving: Bread, Milk, Soda, Notebook, Ball Pen, USB Cable, Potato Chips
    // Low stock: Basmati Rice (stock: 4, reorder: 15), Olive Oil (stock: 2, reorder: 10), Wireless Mouse (stock: 3, reorder: 10)
    // Dead stock: Laser Pointer Pen (0 sales 30d), Vintage Cassette Adapter (0 sales 30d), Specialty Herbal Tea (0 sales 30d)
    const productList = [
      // Groceries
      { name: 'Organic Whole Milk 1L', sku: 'GRO-MLK-01', barcode: '8901001', category: 'Groceries', cost: 42.0, price: 60.0, stock: 48, reorder: 20, unit: 'Bottle' },
      { name: 'Multigrain Brown Bread 400g', sku: 'GRO-BRD-02', barcode: '8901002', category: 'Groceries', cost: 30.0, price: 50.0, stock: 35, reorder: 15, unit: 'Pack' },
      { name: 'Premium Basmati Rice 5kg', sku: 'GRO-RIC-03', barcode: '8901003', category: 'Groceries', cost: 380.0, price: 520.0, stock: 4, reorder: 15, unit: 'Bag' }, // Low stock!
      { name: 'Cold Pressed Olive Oil 1L', sku: 'GRO-OIL-04', barcode: '8901004', category: 'Groceries', cost: 650.0, price: 890.0, stock: 2, reorder: 10, unit: 'Bottle' }, // Low stock!
      { name: 'Farm Fresh Brown Eggs 12pk', sku: 'GRO-EGG-05', barcode: '8901005', category: 'Groceries', cost: 70.0, price: 100.0, stock: 40, reorder: 15, unit: 'Box' },
      { name: 'Pure Himalayan Honey 500g', sku: 'GRO-HNY-06', barcode: '8901006', category: 'Groceries', cost: 180.0, price: 260.0, stock: 18, reorder: 8, unit: 'Jar' },
      { name: 'Artisanal Specialty Herbal Tea 100g', sku: 'GRO-TEA-07', barcode: '8901007', category: 'Groceries', cost: 240.0, price: 390.0, stock: 22, reorder: 5, unit: 'Tin' }, // Dead stock!

      // Snacks & Beverages
      { name: 'Crunchy Salted Potato Chips 100g', sku: 'SNA-CHP-01', barcode: '8902001', category: 'Snacks & Beverages', cost: 18.0, price: 30.0, stock: 65, reorder: 25, unit: 'Pack' },
      { name: 'Dark Roasted Espresso Beans 250g', sku: 'SNA-COF-02', barcode: '8902002', category: 'Snacks & Beverages', cost: 210.0, price: 340.0, stock: 24, reorder: 10, unit: 'Pouch' },
      { name: 'Sparkling Mineral Water 750ml', sku: 'SNA-WTR-03', barcode: '8902003', category: 'Snacks & Beverages', cost: 25.0, price: 45.0, stock: 50, reorder: 20, unit: 'Bottle' },
      { name: 'Roasted Almonds & Raisins Mix 200g', sku: 'SNA-NUT-04', barcode: '8902004', category: 'Snacks & Beverages', cost: 160.0, price: 240.0, stock: 15, reorder: 10, unit: 'Pack' },
      { name: 'Belgian Dark Chocolate 85% 100g', sku: 'SNA-CHO-05', barcode: '8902005', category: 'Snacks & Beverages', cost: 110.0, price: 175.0, stock: 30, reorder: 12, unit: 'Bar' },

      // Stationery & Office
      { name: 'Executive Ruled Hardbound Notebook A5', sku: 'STA-NTB-01', barcode: '8903001', category: 'Stationery', cost: 95.0, price: 160.0, stock: 45, reorder: 15, unit: 'Piece' },
      { name: 'Smooth Flow Gel Ballpoint Pen Blue (Pack of 5)', sku: 'STA-PEN-02', barcode: '8903002', category: 'Stationery', cost: 45.0, price: 80.0, stock: 70, reorder: 25, unit: 'Pack' },
      { name: 'Multipurpose Copier Paper A4 500 Sheets', sku: 'STA-PPR-03', barcode: '8903003', category: 'Stationery', cost: 220.0, price: 310.0, stock: 28, reorder: 10, unit: 'Ream' },
      { name: 'Neon Sticky Notes Pad 3x3 (4 Colors)', sku: 'STA-NTX-04', barcode: '8903004', category: 'Stationery', cost: 35.0, price: 65.0, stock: 55, reorder: 20, unit: 'Pack' },
      { name: 'Executive Presentation Laser Pointer Pen', sku: 'STA-LSR-05', barcode: '8903005', category: 'Stationery', cost: 320.0, price: 550.0, stock: 16, reorder: 5, unit: 'Piece' }, // Dead stock!

      // Electronics & Accessories
      { name: 'Braided USB-C Fast Charging Cable 1.5m', sku: 'ELE-CBL-01', barcode: '8904001', category: 'Electronics', cost: 140.0, price: 299.0, stock: 32, reorder: 15, unit: 'Piece' },
      { name: 'Compact Ergonomic Wireless Mouse', sku: 'ELE-MOU-02', barcode: '8904002', category: 'Electronics', cost: 380.0, price: 699.0, stock: 3, reorder: 12, unit: 'Piece' }, // Low stock & High Demand!
      { name: 'High-Speed 64GB USB 3.2 Flash Drive', sku: 'ELE-USB-03', barcode: '8904003', category: 'Electronics', cost: 260.0, price: 499.0, stock: 20, reorder: 10, unit: 'Piece' },
      { name: 'Magnetic Desk Phone Stand Aluminum', sku: 'ELE-STD-04', barcode: '8904004', category: 'Electronics', cost: 220.0, price: 450.0, stock: 19, reorder: 8, unit: 'Piece' },
      { name: 'Bluetooth In-Ear Sports Earbuds', sku: 'ELE-EAR-05', barcode: '8904005', category: 'Electronics', cost: 750.0, price: 1299.0, stock: 12, reorder: 6, unit: 'Piece' },
      { name: 'Vintage 3.5mm Audio Cassette Adapter', sku: 'ELE-CAS-06', barcode: '8904006', category: 'Electronics', cost: 120.0, price: 250.0, stock: 14, reorder: 4, unit: 'Piece' }, // Dead stock!

      // Personal Care
      { name: 'Organic Aloe Vera Moisturizing Gel 200ml', sku: 'PER-ALV-01', barcode: '8905001', category: 'Personal Care', cost: 90.0, price: 160.0, stock: 26, reorder: 10, unit: 'Tube' },
      { name: 'Antibacterial Hand Cleanser Citrus 500ml', sku: 'PER-SAN-02', barcode: '8905002', category: 'Personal Care', cost: 85.0, price: 140.0, stock: 38, reorder: 15, unit: 'Bottle' },
      { name: 'Bamboo Charcoal Toothbrush (Pack of 4)', sku: 'PER-BRS-03', barcode: '8905003', category: 'Personal Care', cost: 75.0, price: 135.0, stock: 34, reorder: 12, unit: 'Pack' },
      { name: 'Activated Carbon Deep Clean Soap 125g', sku: 'PER-SOP-04', barcode: '8905004', category: 'Personal Care', cost: 35.0, price: 65.0, stock: 50, reorder: 20, unit: 'Bar' }
    ];

    // Append 70 New Unique SKUs (27 base + 70 new = 97 total SKUs)
    NEW_70_SKUS.forEach((item) => {
      productList.push(item);
    });

    const insertedProducts: Array<{ id: number; name: string; sku: string; cost: number; price: number; stock: number }> = [];

    productList.forEach((p) => {
      const res = insertProduct.run(p.name, p.sku, p.barcode, p.category, p.cost, p.price, p.stock, p.reorder, p.unit);
      insertedProducts.push({
        id: Number(res.lastInsertRowid),
        name: p.name,
        sku: p.sku,
        cost: p.cost,
        price: p.price,
        stock: p.stock
      });
    });

    console.log(`Inserted ${insertedProducts.length} products.`);

    console.log('Inserting initial RESTOCK inventory transaction records...');
    const insertInvTx = db.prepare(`
      INSERT INTO inventory_transactions (product_id, type, quantity_change, stock_after, reference_id, reason, created_by, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const thirtyFiveDaysAgo = new Date();
    thirtyFiveDaysAgo.setDate(thirtyFiveDaysAgo.getDate() - 35);
    const initialDateStr = thirtyFiveDaysAgo.toISOString().replace('T', ' ').substring(0, 19);

    insertedProducts.forEach((p) => {
      insertInvTx.run(p.id, 'RESTOCK', p.stock + 20, p.stock + 20, 'INITIAL-STOCK', 'Opening Inventory Setup', 1, initialDateStr);
    });

    console.log('Generating realistic historical sales over past 30 days...');
    // Fast moving products (IDs ~ 1, 2, 8, 14, 18) sell frequently
    // Dead stock products (IDs 7, 17, 23) get 0 sales in the last 30 days!
    const insertSale = db.prepare(`
      INSERT INTO sales (invoice_number, customer_id, subtotal, tax_rate, tax_amount, discount_rate, discount_amount, total_amount, payment_method, cashier_id, receipt_token, notes, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertSaleItem = db.prepare(`
      INSERT INTO sale_items (sale_id, product_id, quantity, unit_cost_price, unit_price, total_price)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const paymentMethods: Array<'cash' | 'card' | 'upi'> = ['cash', 'card', 'upi'];
    let invoiceCounter = 1001;

    // We generate sales across day -30 up to day 0 (today)
    for (let daysAgo = 30; daysAgo >= 0; daysAgo--) {
      // 1 to 4 sales per day
      const salesTodayCount = daysAgo === 0 ? 3 : ((daysAgo % 3) + 1);

      for (let s = 0; s < salesTodayCount; s++) {
        const saleDate = new Date();
        saleDate.setDate(saleDate.getDate() - daysAgo);
        // Vary hour between 09:00 and 20:00
        saleDate.setHours(9 + (s * 3) + (daysAgo % 4), (s * 17) % 60, 0, 0);
        const saleDateStr = saleDate.toISOString().replace('T', ' ').substring(0, 19);

        const customerId = ((invoiceCounter + s) % 7) + 1;
        const cashierId = (s % 2 === 0) ? 3 : 2; // Cashier or Manager
        const payMethod = paymentMethods[(invoiceCounter + daysAgo) % paymentMethods.length];

        // Select 1 to 3 items that are NOT dead stock
        // Dead stock IDs: 7, 17, 23
        const eligibleProducts = insertedProducts.filter(p => p.id !== 7 && p.id !== 17 && p.id !== 23);
        const item1 = eligibleProducts[(invoiceCounter + s * 2) % eligibleProducts.length];
        const item2 = eligibleProducts[(invoiceCounter + s * 5 + 3) % eligibleProducts.length];

        const selectedItems = [item1];
        if (daysAgo % 2 === 0 && item2.id !== item1.id) {
          selectedItems.push(item2);
        }

        let subtotal = 0;
        const itemsToInsert: Array<{ product: typeof item1; qty: number; lineTotal: number }> = [];

        selectedItems.forEach(item => {
          const qty = (item.id === 1 || item.id === 2 || item.id === 8 || item.id === 14) ? ((invoiceCounter % 3) + 1) : 1;
          const lineTotal = item.price * qty;
          subtotal += lineTotal;
          itemsToInsert.push({ product: item, qty, lineTotal });
        });

        const discountRate = (daysAgo % 5 === 0) ? 5 : 0;
        const discountAmount = Math.round((subtotal * discountRate) / 100);
        const taxableAmount = subtotal - discountAmount;
        const taxRate = 12; // 12% GST
        const taxAmount = Math.round((taxableAmount * taxRate) / 100);
        const totalAmount = taxableAmount + taxAmount;

        const invoiceNumber = `INV-2026-${invoiceCounter++}`;
        const receiptToken = crypto.randomBytes(16).toString('hex');
        const saleRes = insertSale.run(
          invoiceNumber,
          customerId,
          subtotal,
          taxRate,
          taxAmount,
          discountRate,
          discountAmount,
          totalAmount,
          payMethod,
          cashierId,
          receiptToken,
          daysAgo === 0 ? "Today's retail counter checkout" : 'Store POS Sale',
          saleDateStr
        );

        const saleId = Number(saleRes.lastInsertRowid);

        itemsToInsert.forEach(it => {
          insertSaleItem.run(
            saleId,
            it.product.id,
            it.qty,
            it.product.cost,
            it.product.price,
            it.lineTotal
          );

          // Log SALE transaction
          insertInvTx.run(
            it.product.id,
            'SALE',
            -it.qty,
            Math.max(0, it.product.stock),
            invoiceNumber,
            `Sale checkout invoice #${invoiceNumber}`,
            cashierId,
            saleDateStr
          );
        });
      }
    }

    console.log(`Generated ${invoiceCounter - 1001} historical retail sales and matching transaction records.`);
    console.log('Seeding completed successfully!');
  });

  seedTx();
}

// Allow running directly via ts-node
if (require.main === module) {
  seedDatabase()
    .then(() => {
      console.log('Database seeded successfully!');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Database seeding failed:', err);
      process.exit(1);
    });
}
