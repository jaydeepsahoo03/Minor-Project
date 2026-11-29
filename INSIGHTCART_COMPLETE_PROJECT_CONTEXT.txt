================================================================================
INSIGHTCART — AI-POWERED RETAIL SALES INTELLIGENCE SYSTEM
COMPLETE PROJECT KNOWLEDGE BASE FOR AI CONTEXT
================================================================================

Document Purpose: This file contains everything an AI assistant needs to fully
understand the InsightCart project — its purpose, architecture, every file and
folder, database schema, algorithms, business logic, API endpoints, frontend
pages, data models, technology choices, and operational behavior.

Authors: Arya (07013302723) & Jaydeep Sahoo (06113302723)
Institution: HMR Institute of Technology and Management (HMRITM), Delhi
Guide: Dr. Gurminder Kaur
Project Type: Minor Project / B.Tech CSE

================================================================================
1. PROJECT OVERVIEW
================================================================================

InsightCart is a full-stack, offline-first retail sales intelligence system
designed for small and medium Indian retailers (kirana stores, stationery shops,
electronics retailers). It combines:

  - Point-of-Sale (POS) billing with GST calculation and PDF invoicing
  - Real-time inventory tracking with full audit trail
  - AI-powered demand forecasting using a 7-day moving average algorithm
  - Automated dead stock detection and tiered markdown recommendations
  - A composite Retail Health Score (0-100 points, graded A+ through D)
  - Interactive analytics dashboards with 10+ chart types
  - Role-based access control (Admin, Manager, Cashier)
  - Digital bill sharing via unique receipt tokens and QR codes
  - CSV and PDF report exports

The system runs as both a web application and a native desktop application
(via Electron), with an embedded SQLite database requiring zero server setup.

================================================================================
2. DIRECTORY STRUCTURE
================================================================================

MINOR PROJECT/
├── package.json                  # Root monorepo package (scripts to run both)
├── .gitignore
├── ARCHITECTURE.md
├── MVP.md
├── PRD.md                        # Product Requirements Document
│
├── backend/                      # Express.js + TypeScript REST API
│   ├── package.json              # Backend dependencies
│   ├── tsconfig.json
│   └── src/
│       ├── app.ts                # Express app setup (CORS, JSON, routes, error handler)
│       ├── server.ts             # Server entrypoint (init DB, listen on port 4000)
│       ├── config/
│       │   └── index.ts          # Config: port, JWT secret, DB path, public URL
│       ├── db/
│       │   ├── index.ts          # SQLite database connection wrapper (node:sqlite native)
│       │   ├── init.ts           # Schema initialization (runs schema.sql)
│       │   ├── seed.ts           # Seeds 97 products, 11 customers, 74 sales, 3 users
│       │   └── seedNewSkus.ts    # Additional 70 SKU definitions
│       ├── middleware/
│       │   ├── authMiddleware.ts  # JWT verification + role-based access guard
│       │   ├── errorMiddleware.ts # Global error handler
│       │   └── validateMiddleware.ts # Zod schema validation middleware
│       ├── routes/
│       │   ├── index.ts          # Route aggregator
│       │   ├── authRoutes.ts     # /api/auth/*
│       │   ├── productRoutes.ts  # /api/products/*
│       │   ├── inventoryRoutes.ts # /api/inventory/*
│       │   ├── saleRoutes.ts     # /api/sales/*
│       │   ├── dashboardRoutes.ts # /api/dashboard/*
│       │   ├── forecastRoutes.ts  # /api/forecast/*
│       │   ├── recommendationRoutes.ts # /api/recommendations/*
│       │   └── reportRoutes.ts    # /api/reports/*
│       ├── controllers/
│       │   ├── AuthController.ts
│       │   ├── ProductController.ts
│       │   ├── InventoryController.ts
│       │   ├── SaleController.ts
│       │   ├── DashboardController.ts
│       │   ├── ForecastController.ts
│       │   ├── RecommendationController.ts
│       │   └── ReportController.ts
│       ├── services/
│       │   ├── AuthService.ts         # Login, JWT generation, password reset
│       │   ├── ProductService.ts      # CRUD for products
│       │   ├── InventoryService.ts    # Stock adjustments with audit logging
│       │   ├── BillingService.ts      # Atomic POS checkout (validate → deduct → invoice)
│       │   ├── DashboardService.ts    # Aggregated stats, fast/slow movers, analytics
│       │   ├── ForecastService.ts     # 7-day moving average demand forecasting
│       │   ├── RecommendationService.ts # Low stock, dead stock, reorder, intelligence charts
│       │   ├── HealthScoreService.ts  # 4-pillar composite retail health score
│       │   ├── ReportService.ts       # Sales/inventory/profit reports + CSV generation
│       │   └── PdfInvoiceService.ts   # PDFKit-based A4 tax invoice generation
│       ├── repositories/
│       │   ├── UserRepository.ts
│       │   ├── ProductRepository.ts
│       │   ├── CustomerRepository.ts
│       │   ├── SaleRepository.ts
│       │   ├── InventoryRepository.ts
│       │   └── ReportRepository.ts
│       ├── schemas/
│       │   └── index.ts           # Zod validation schemas for all API inputs
│       └── types/
│           └── index.ts           # All TypeScript interfaces/types
│
├── frontend/                     # React 18 + Vite + TypeScript SPA
│   ├── package.json
│   ├── index.html
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── tsconfig.json
│   └── src/
│       ├── App.tsx               # Route definitions and protected layout
│       ├── main.tsx              # React entry point
│       ├── index.css             # Tailwind imports and global styles
│       ├── components/
│       │   ├── common/
│       │   │   ├── Badge.tsx
│       │   │   ├── Button.tsx
│       │   │   ├── Card.tsx
│       │   │   ├── ChartExportWrapper.tsx  # Wraps charts with PNG/SVG download buttons
│       │   │   ├── Input.tsx
│       │   │   ├── Modal.tsx
│       │   │   └── StatCard.tsx
│       │   └── layout/
│       │       ├── Navbar.tsx     # Top navigation bar with user menu
│       │       └── Sidebar.tsx    # Left sidebar with navigation links
│       ├── pages/
│       │   ├── LoginPage.tsx      # Authentication page with password reset
│       │   ├── DashboardPage.tsx  # Main analytics dashboard (1148 lines)
│       │   ├── ProductsPage.tsx   # Product catalog CRUD management
│       │   ├── InventoryPage.tsx  # Stock levels, adjustments, transaction history
│       │   ├── BillingPosPage.tsx # Full POS terminal with cart, GST, discounts
│       │   ├── RecommendationsPage.tsx # AI insights: health score, dead stock, reorders
│       │   ├── ReportsPage.tsx    # Sales, inventory, profit reports with CSV export
│       │   ├── ProfilePage.tsx    # User profile editing
│       │   └── DigitalBillPage.tsx # Public bill view (no auth required, via token)
│       ├── services/
│       │   └── api.ts            # Complete API client with typed methods
│       ├── store/
│       │   ├── useAuthStore.ts   # Zustand auth state (login, logout, JWT persistence)
│       │   └── useCartStore.ts   # Zustand POS cart state (items, tax, discount calc)
│       └── types/
│           └── index.ts          # Frontend TypeScript type definitions
│
├── database/
│   ├── retailiq.db               # SQLite database file (production data)
│   ├── retailiq.db-shm           # SQLite shared memory (WAL mode)
│   ├── retailiq.db-wal           # SQLite write-ahead log
│   └── schema.sql                # Complete SQL schema definition
│
├── electron/                     # Electron desktop wrapper
│   ├── package.json
│   ├── electron-builder.json     # Build configuration for packaging
│   ├── run.js                    # Dev launch script
│   ├── tsconfig.json
│   └── src/
│       ├── main.ts               # Electron main process (window, backend lifecycle)
│       └── preload.ts            # Context bridge for renderer process
│
├── docs/
│   ├── API_DOCUMENTATION.md
│   ├── ARCHITECTURE.md
│   ├── MVP.md
│   ├── PRD.md
│   └── SETUP_GUIDE.md
│
└── research paper/
    ├── InsightCart Research Paper.docx
    ├── InsightCart_Paper_Enhanced_With_Tables_And_Figures.docx
    ├── InsightCart_Complete_Research_Paper.md
    └── figures/                  # 7 publication-quality PNG charts (300 DPI)

================================================================================
3. TECHNOLOGY STACK (WITH EXACT VERSIONS)
================================================================================

LAYER              | TECHNOLOGY                  | VERSION    | PURPOSE
-------------------|-----------------------------|------------|----------------------------------
Runtime            | Node.js                     | v22.5+     | Server runtime with native SQLite
Language           | TypeScript                  | v5.4       | Type-safe full-stack development
Backend Framework  | Express.js                  | v4.19      | REST API server
Database           | SQLite 3 (node:sqlite)      | Native     | Embedded ACID relational database
DB Journal Mode    | WAL (Write-Ahead Logging)   | -          | Concurrent read/write performance
Authentication     | JSON Web Tokens (JWT)       | v9.0       | Stateless session tokens (24h TTL)
Password Hashing   | bcryptjs                    | v2.4       | Salted bcrypt hashing (10 rounds)
Input Validation   | Zod                         | v3.23      | Runtime schema validation
PDF Generation     | PDFKit                      | v0.15      | Vector PDF invoices (A4 format)
Frontend Framework | React                       | v18.3      | Declarative component-based UI
Build Tool         | Vite                        | v5.2       | Fast HMR development server
CSS Framework      | Tailwind CSS                | v3.4       | Utility-first responsive styling
Charts             | Recharts                    | v2.12      | SVG-based interactive charts
Icons              | Lucide React                | v0.378     | Consistent icon library
State Management   | Zustand                     | v4.5       | Lightweight reactive stores
Client Routing     | React Router DOM            | v6.23      | SPA navigation
Desktop Shell      | Electron                    | v28.x      | Native desktop packaging
Package Manager    | npm                         | -          | Dependency management

IMPORTANT TECHNICAL DECISIONS:
- NO external ORM (no Prisma, no Sequelize) — raw SQL via native node:sqlite
- NO external database server — SQLite is embedded, zero-config
- NO cloud dependency — fully offline-first, runs on a single computer
- The database wrapper in db/index.ts uses Node.js 22.5+ native `node:sqlite`
  module (DatabaseSync), NOT the npm `better-sqlite3` package
- WAL journal mode + PRAGMA synchronous=NORMAL for performance
- PRAGMA foreign_keys=ON enforced at connection time
- PRAGMA busy_timeout=5000 for concurrent access

================================================================================
4. DATABASE SCHEMA (SQLite)
================================================================================

The database has 6 core tables plus a system table (sqlite_sequence).
Schema file: database/schema.sql

4.1 TABLE: users
-----------------
Purpose: Store system operators with role-based access control.
Columns:
  - id              INTEGER PRIMARY KEY AUTOINCREMENT
  - username         TEXT UNIQUE NOT NULL
  - password_hash    TEXT NOT NULL (bcrypt, 10 salt rounds)
  - full_name        TEXT NOT NULL
  - role             TEXT CHECK(role IN ('admin', 'manager', 'cashier')) DEFAULT 'cashier'
  - email            TEXT (nullable)
  - phone            TEXT (nullable)
  - profile_picture  TEXT (nullable, base64 or URL)
  - reset_token      TEXT (nullable, for password recovery)
  - reset_token_expires DATETIME (nullable)
  - is_active        INTEGER NOT NULL DEFAULT 1
  - created_at       DATETIME DEFAULT CURRENT_TIMESTAMP

Default seeded users:
  - admin / admin123 (role: admin)
  - manager / manager123 (role: manager)
  - cashier / cashier123 (role: cashier)

4.2 TABLE: products
--------------------
Purpose: Product catalog with pricing and stock tracking.
Columns:
  - id              INTEGER PRIMARY KEY AUTOINCREMENT
  - name            TEXT NOT NULL
  - sku             TEXT UNIQUE NOT NULL (format: CAT-CODE-NN, e.g., GRO-MLK-01)
  - barcode         TEXT (nullable)
  - category        TEXT NOT NULL
  - cost_price      REAL NOT NULL CHECK(cost_price >= 0)
  - selling_price   REAL NOT NULL CHECK(selling_price >= 0)
  - stock           INTEGER NOT NULL DEFAULT 0 CHECK(stock >= 0)
  - reorder_level   INTEGER NOT NULL DEFAULT 10 CHECK(reorder_level >= 0)
  - unit            TEXT DEFAULT 'Unit' (e.g., Bottle, Pack, Piece, Bar, Kg)
  - is_active       INTEGER NOT NULL DEFAULT 1
  - created_at      DATETIME DEFAULT CURRENT_TIMESTAMP
  - updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP

Seeded data: 97 products across 11 categories:
  Categories: Groceries (7), Snacks & Beverages (12), Stationery (12),
  Electronics (13), Personal Care (11), Beverages (7), Clothing (7),
  Grocery (7), Health & Wellness (7), Home & Kitchen (7),
  Household Essentials (7)

Indexes: idx_products_category, idx_products_sku, idx_products_stock

4.3 TABLE: customers
---------------------
Purpose: Customer records for billing and purchase tracking.
Columns:
  - id              INTEGER PRIMARY KEY AUTOINCREMENT
  - name            TEXT NOT NULL
  - phone           TEXT (nullable)
  - email           TEXT (nullable)
  - created_at      DATETIME DEFAULT CURRENT_TIMESTAMP

Seeded data: 11 customers (including "Walk-in Retail Customer")

4.4 TABLE: sales
-----------------
Purpose: Transaction headers with tax and discount calculations.
Columns:
  - id              INTEGER PRIMARY KEY AUTOINCREMENT
  - invoice_number   TEXT UNIQUE NOT NULL (format: INV-YYYYMM-NNNN)
  - customer_id      INTEGER REFERENCES customers(id) ON DELETE SET NULL
  - subtotal         REAL NOT NULL DEFAULT 0
  - tax_rate         REAL NOT NULL DEFAULT 0 (percentage, default 12% GST)
  - tax_amount       REAL NOT NULL DEFAULT 0
  - discount_rate    REAL NOT NULL DEFAULT 0 (percentage)
  - discount_amount  REAL NOT NULL DEFAULT 0
  - total_amount     REAL NOT NULL DEFAULT 0
  - payment_method   TEXT CHECK(payment_method IN ('cash','card','upi','other'))
  - cashier_id       INTEGER REFERENCES users(id) ON DELETE SET NULL
  - receipt_token    TEXT UNIQUE (nullable, 32-char hex for public bill URL)
  - notes            TEXT (nullable)
  - created_at       DATETIME DEFAULT CURRENT_TIMESTAMP

Seeded data: 74 sales transactions, total revenue ~₹68,617

Formula: total_amount = (subtotal - discount_amount) + tax_amount
         discount_amount = subtotal * (discount_rate / 100)
         tax_amount = (subtotal - discount_amount) * (tax_rate / 100)

Indexes: idx_sales_created_at, idx_sales_invoice

4.5 TABLE: sale_items
----------------------
Purpose: Line items within each sale transaction.
Columns:
  - id              INTEGER PRIMARY KEY AUTOINCREMENT
  - sale_id         INTEGER NOT NULL REFERENCES sales(id) ON DELETE CASCADE
  - product_id      INTEGER NOT NULL REFERENCES products(id) ON DELETE RESTRICT
  - quantity         INTEGER NOT NULL CHECK(quantity > 0)
  - unit_cost_price  REAL NOT NULL DEFAULT 0 (snapshot at time of sale)
  - unit_price       REAL NOT NULL CHECK(unit_price >= 0) (selling price snapshot)
  - total_price      REAL NOT NULL CHECK(total_price >= 0)

Seeded data: 123 sale line items

Formula: total_price = unit_price * quantity

Indexes: idx_sale_items_sale_id, idx_sale_items_product_id

4.6 TABLE: inventory_transactions
-----------------------------------
Purpose: Complete audit trail of every stock change.
Columns:
  - id              INTEGER PRIMARY KEY AUTOINCREMENT
  - product_id      INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE
  - type            TEXT CHECK(type IN ('SALE','RESTOCK','ADJUSTMENT','DAMAGE','RETURN'))
  - quantity_change  INTEGER NOT NULL (negative for outflow, positive for inflow)
  - stock_after     INTEGER NOT NULL CHECK(stock_after >= 0)
  - reference_id    TEXT (nullable, e.g., invoice number for SALE type)
  - reason          TEXT (nullable, human-readable description)
  - created_by      INTEGER REFERENCES users(id) ON DELETE SET NULL
  - created_at      DATETIME DEFAULT CURRENT_TIMESTAMP

Seeded data: 221 inventory transactions

Indexes: idx_inv_tx_product_id, idx_inv_tx_created_at

================================================================================
5. BACKEND ARCHITECTURE (Service Layer Pattern)
================================================================================

The backend follows a strict layered architecture:
  Routes → Controllers → Services → Repositories → Database (SQLite)

5.1 AUTHENTICATION SYSTEM
---------------------------
File: services/AuthService.ts

- Login: Accepts username + password, verifies bcrypt hash, returns JWT token
- JWT payload: { id, username, role }
- JWT secret: configurable via env, default 'insightcart-jwt-secret-key-production-2026'
- JWT expiry: 24 hours
- Token format: Bearer token in Authorization header
- Password reset: Generates 32-byte random hex token, stores with 1-hour expiry
- Middleware: authenticateJwt() extracts and verifies token from header or query param
- Role guard: requireRole(['admin','manager']) checks user.role against allowed list

Role permissions (enforced by middleware):
  - admin: Full access to everything
  - manager: View analytics, reports, recommendations (no product/user management)
  - cashier: Billing, POS, product lookup only

5.2 PRODUCT SERVICE
---------------------
File: services/ProductService.ts

- getAllProducts(filters): Retrieves products with optional search, category, status filter
  Status filters: 'all', 'in_stock', 'low_stock', 'out_of_stock', 'dead_stock'
- getProductById(id): Single product retrieval
- createProduct(data): Creates new product, validates unique SKU
- updateProduct(id, data): Partial update, re-validates SKU uniqueness if changed
- deleteProduct(id): Soft-delete (sets is_active = 0)
- getCategories(): Returns distinct category list

5.3 INVENTORY SERVICE
-----------------------
File: services/InventoryService.ts

- adjustStock(data): Atomic stock adjustment within a SQLite transaction
  - Validates product exists
  - For DAMAGE type: automatically negates positive quantity
  - Prevents negative stock (throws error if stock + change < 0)
  - Updates products.stock via productRepo.updateStock()
  - Logs entry in inventory_transactions with type, quantity_change, stock_after
  - Returns updated product and transaction record
- getTransactionHistory(options): Paginated inventory transaction log

5.4 BILLING / POS SERVICE
----------------------------
File: services/BillingService.ts

The createBill() method is the most critical operation. It runs atomically in a
single SQLite transaction (BEGIN IMMEDIATE → COMMIT/ROLLBACK):

Step 1: Validate cart is not empty
Step 2: Find or create customer (by phone number lookup, or create new)
Step 3: For each cart item:
        - Validate product exists and is active
        - Validate stock >= requested quantity
        - Calculate line total = selling_price * quantity
        - Accumulate subtotal
Step 4: Calculate financial totals:
        - discount_amount = subtotal * (discountRate / 100)
        - taxable_amount = subtotal - discount_amount
        - tax_amount = taxable_amount * (taxRate / 100), default taxRate = 12%
        - total_amount = taxable_amount + tax_amount
Step 5: Generate unique invoice number (format: INV-YYYYMM-NNNN)
Step 6: Generate receipt_token (32-byte random hex for digital bill URL)
Step 7: Insert into sales table
Step 8: Insert into sale_items table (with snapshot of cost_price and selling_price)
Step 9: For each item:
        - Deduct stock: products.stock -= quantity
        - Log inventory_transaction of type 'SALE'
Step 10: Return sale with public receipt URL: http://{LAN_IP}:{port}/bill/{token}

5.5 DEMAND FORECASTING SERVICE
---------------------------------
File: services/ForecastService.ts

Algorithm: 7-Day Simple Moving Average (SMA)

For each active product:
  1. Query: SUM(sale_items.quantity) WHERE sale date >= now - 7 days
  2. dailyVelocity = salesLast7Days / 7.0  (units per day)
  3. forecast7dDemand  = dailyVelocity * 7   (round to integer)
  4. forecast14dDemand = dailyVelocity * 14
  5. forecast30dDemand = dailyVelocity * 30
  6. daysToStockout = currentStock / dailyVelocity (or -1 if velocity = 0)
  7. stockoutRisk classification:
     - stock = 0                    → CRITICAL
     - daysToStockout <= 3          → CRITICAL
     - daysToStockout <= 7          → HIGH
     - daysToStockout <= 14         → MODERATE
     - daysToStockout <= 30         → LOW
     - daysToStockout > 30          → ADEQUATE

Output: Array of ForecastItem sorted by sales_last_7_days DESC, stock ASC

5.6 RECOMMENDATION SERVICE
-----------------------------
File: services/RecommendationService.ts

A. Low Stock Alerts:
   - Products where stock <= reorder_level AND is_active = 1
   - Returns deficit (reorder_level - stock)

B. Dead Stock Detection:
   - Products with stock > 0 AND (last sale > 30 days ago OR never sold)
   - Calculates capitalTiedUp = stock * cost_price
   - Tiered discount recommendations:
     * 30-45 days inactive → 15% discount
     * 45-60 days inactive → 25% discount
     * > 60 days inactive  → 40% discount

C. Reorder Recommendations:
   - Uses ForecastService to get demand predictions
   - Products needing reorder: forecast7dDemand > currentStock OR stock <= reorderLevel
   - targetStock = max(reorderLevel * 2, ceil(dailyVelocity * 14))
   - suggestedReorderQuantity = max(reorderLevel, targetStock - currentStock)
   - estimatedCost = suggestedReorderQuantity * cost_price
   - Urgency: HIGH if stock <= reorderLevel or daysToStockout <= 4, else MEDIUM

D. Apply Dead Stock Discount (POST action):
   - Takes array of productIds and discountPercent (1-90%)
   - Updates selling_price: newPrice = max(1, oldPrice * (1 - discount/100))
   - Returns old/new valuation, capital tied up, estimated recovery value

E. Intelligence Charts Data:
   - Sales Velocity: 30-day daily unit trend, fastest products, category velocity
   - Inventory Turns: Category and product-level turnover ratios (annualized COGS / inventory cost)
   - Gross Margins: By product, by category, 14-day margin trend
   - Availability: Stock distribution (healthy/low/out-of-stock), deficit items

5.7 HEALTH SCORE SERVICE
---------------------------
File: services/HealthScoreService.ts

Composite Retail Health Score (0-100 points):

Pillar 1: Stock Availability (Max 20 points)
  Formula: (healthySKUs / totalActiveSKUs) * 20
  Where healthy = stock > reorder_level
  Status thresholds: >=16 EXCELLENT, >=12 GOOD, >=8 FAIR, else POOR

Pillar 2: Inventory Health (Max 25 points)
  Formula: (1 - deadStockRatio) * 25
  Dead stock = products with 0 sales in last 30 days AND stock > 0
  Status thresholds: >=21 EXCELLENT, >=17 GOOD, >=12 FAIR, else POOR

Pillar 3: Profitability (Max 25 points)
  Formula: min(1, grossMarginPercent / 35) * 25
  Gross margin = (totalRevenue - totalCOGS) / totalRevenue * 100
  Benchmark: 35%+ gross margin = full 25 points
  Status thresholds: >=20 EXCELLENT, >=15 GOOD, >=10 FAIR, else POOR

Pillar 4: Sales Performance (Max 30 points)
  Formula: min(1, ordersLast7Days / 14) * 30
  Benchmark: 14+ orders per week (2/day) = full 30 points
  Status thresholds: >=25 EXCELLENT, >=18 GOOD, >=12 FAIR, else POOR

Overall Grade:
  >= 90 → A+
  >= 80 → A
  >= 70 → B
  >= 55 → C
  <  55 → D

Automated recommendations are generated based on which pillars underperform.

5.8 REPORT SERVICE
--------------------
File: services/ReportService.ts

Three report types with summary + detailed rows:
  1. Sales Report: Revenue, COGS, tax, discount breakdown by invoice
  2. Inventory Report: Stock valuation (cost vs retail), status per product
  3. Profit Report: Per-product gross profit, margin %, category summaries

Each report has a CSV export method that generates proper CSV strings with
quoted fields and headers.

5.9 PDF INVOICE SERVICE
--------------------------
File: services/PdfInvoiceService.ts

Generates A4-sized professional tax invoices using PDFKit:
  - Store branding: "InsightCart Store" with address and GSTIN
  - Invoice metadata: number, date, payment method
  - Customer and cashier details
  - Line item table with alternating row colors: #, Item, SKU, Qty, Rate, Amount
  - Financial summary: subtotal, discount, GST, grand total (green accent box)
  - Terms and conditions footer
  - Colors: Primary #0f172a, Secondary #475569, Accent #059669 (emerald)

================================================================================
6. REST API ENDPOINTS
================================================================================

Base URL: http://localhost:4000/api
Authentication: Bearer JWT token in Authorization header

6.1 Health Check
  GET /api/health → { status: 'ok', service: 'InsightCart Backend API', timestamp }

6.2 Authentication (/api/auth)
  POST /api/auth/login            → { token, user }
  GET  /api/auth/me               → { user } (requires auth)
  PUT  /api/auth/profile          → { user } (update name, email, phone, picture)
  POST /api/auth/forgot-password  → { message, resetToken, resetUrl }
  POST /api/auth/reset-password   → { message }
  POST /api/auth/logout           → { success }

6.3 Products (/api/products)
  GET    /api/products              → { products[] } (query: search, category, status)
  GET    /api/products/categories   → { categories[] }
  GET    /api/products/:id          → { product }
  POST   /api/products              → { product } (admin only)
  PUT    /api/products/:id          → { product } (admin only)
  DELETE /api/products/:id          → { message } (admin only, soft-delete)

6.4 Inventory (/api/inventory)
  POST /api/inventory/adjust        → { product, transaction } (admin only)
  GET  /api/inventory/transactions  → { transactions[] } (query: productId, type, limit, offset)

6.5 Sales & Billing (/api/sales)
  POST /api/sales                   → { sale } (atomic checkout)
  GET  /api/sales                   → { sales[] } (query: startDate, endDate, customerId, limit)
  GET  /api/sales/:id               → { sale } (with line items)
  GET  /api/sales/:id/invoice-pdf   → Binary PDF stream
  GET  /api/sales/public/:token     → { sale } (no auth, public digital bill)
  GET  /api/sales/public/:token/pdf → Binary PDF stream (no auth)

6.6 Dashboard (/api/dashboard)
  GET /api/dashboard/stats          → { todaySales, todayProfit, todayOrders, lowStockCount,
                                        totalProducts, totalCustomers, salesTrend[14d],
                                        categorySales[], topProducts[5], recentSales[6] }
  GET /api/dashboard/fast-moving    → { products[] } (query: limit, category, dateRange)
  GET /api/dashboard/slow-moving    → { products[] } (query: limit, category, dateRange)
  GET /api/dashboard/analytics      → { monthlySalesTrend, revenueByCategory, inventoryAging,
                                        stockAvailability, profitContribution, topRevenueProducts,
                                        inventoryValueDistribution, categoryPerformance,
                                        seasonalDemand, productLifecycle }

6.7 Demand Forecasting (/api/forecast)
  GET /api/forecast                 → { forecasts[] } (per-product velocity, 7/14/30d demand,
                                        daysToStockout, stockoutRisk)

6.8 Recommendations & Intelligence (/api/recommendations)
  GET  /api/recommendations                → { lowStock[], deadStock[], reorders[], healthScore }
  GET  /api/recommendations/health-score   → { healthScore }
  GET  /api/recommendations/dead-stock     → { deadStock[] }
  GET  /api/recommendations/reorders       → { reorders[] }
  GET  /api/recommendations/low-stock      → { alerts[] }
  GET  /api/recommendations/intelligence-charts → { salesVelocity, inventoryTurns,
                                                     grossMargins, availability }
  POST /api/recommendations/apply-dead-stock-discount → { data } (batch price reduction)

6.9 Reports (/api/reports)
  GET /api/reports/sales            → { summary, rows[] } (query: startDate, endDate)
  GET /api/reports/inventory        → { summary, categoryBreakdown[], rows[] }
  GET /api/reports/profit           → { summary, categorySummary[], rows[] }
  GET /api/reports/export-csv       → CSV file download (query: type, startDate, endDate)

================================================================================
7. FRONTEND ARCHITECTURE
================================================================================

7.1 APPLICATION STRUCTURE
---------------------------
File: App.tsx

Routing (React Router v6):
  Public Routes (no auth required):
    /login          → LoginPage
    /bill/:token    → DigitalBillPage (public receipt viewer)

  Protected Routes (requires JWT):
    /               → DashboardPage (home)
    /billing        → BillingPosPage
    /products       → ProductsPage
    /inventory      → InventoryPage
    /recommendations → RecommendationsPage
    /reports        → ReportsPage
    /profile        → ProfilePage

Layout: Dark theme (bg-slate-900, text-slate-100) with:
  - Left Sidebar (navigation links with icons)
  - Top Navbar (user avatar, store name, logout)
  - Scrollable main content area

7.2 STATE MANAGEMENT
----------------------

A. Auth Store (Zustand): useAuthStore
   State: user, token, isAuthenticated, isLoading
   Actions: login(), logout(), checkAuth(), updateUser()
   Persistence: JWT token stored in localStorage as 'retailiq_token'

B. Cart Store (Zustand): useCartStore
   State: items[], discountRate, taxRate (default 12%), paymentMethod, customer, notes
   Actions: addItem(), updateQuantity(), removeItem(), clearCart(), setDiscountRate(),
            setTaxRate(), setPaymentMethod(), setCustomer(), setNotes()
   Computed: getSubtotal(), getDiscountAmount(), getTaxAmount(), getTotalAmount(), getItemCount()
   Validations: Cannot add more than available stock, quantity <= 0 removes item,
                discount clamped 0-100%

7.3 API CLIENT
----------------
File: services/api.ts

Centralized fetch wrapper with:
  - Automatic JWT Bearer token injection from localStorage
  - JSON Content-Type headers
  - Error extraction from response body
  - Typed return values using TypeScript generics
  - PDF download/preview methods (blob → download link or new tab)
  - CSV export URL construction with token query param

7.4 DASHBOARD PAGE (Most Complex Page)
-----------------------------------------
File: pages/DashboardPage.tsx (1148 lines)

The dashboard is the main analytics hub with:
  - 4 KPI stat cards: Today's Sales, Today's Profit, Today's Orders, Low Stock Count
  - Revenue trend area chart (14-day)
  - Category sales pie chart
  - Top 5 products bar chart
  - Recent transactions table
  - Fast-moving and slow-moving product tabs
  - Advanced analytics section (expandable):
    * Monthly sales trend (bar + line)
    * Revenue by category (horizontal bar)
    * Inventory aging analysis (stacked bar)
    * Stock availability donut
    * Profit contribution by product
    * Top revenue products comparison
    * Inventory value distribution
    * Category performance comparison
    * Seasonal demand analysis
    * Product lifecycle stage analysis

Chart library: Recharts (AreaChart, BarChart, PieChart, LineChart)
Chart colors: ['#10b981', '#3b82f6', '#8b5cf6', '#f59e0b', '#ec4899', '#06b6d4', ...]
All charts wrapped in ChartExportWrapper for PNG/SVG download

7.5 BILLING / POS PAGE
------------------------
File: pages/BillingPosPage.tsx

Full point-of-sale terminal:
  - Product search by name/SKU/barcode
  - Add to cart with quantity validation
  - Cart summary with line totals
  - Discount rate input (percentage)
  - Tax rate input (default 12% GST)
  - Payment method selection (Cash, Card, UPI, Other)
  - Customer details form (name, phone, email)
  - Notes field
  - Checkout button (calls api.sales.create)
  - Post-checkout: View invoice, download PDF, share digital bill QR code

7.6 RECOMMENDATIONS PAGE
---------------------------
File: pages/RecommendationsPage.tsx

  - Retail Health Score display (circular gauge, grade badge, pillar breakdown)
  - Low Stock Alerts table with deficit quantities
  - Dead Stock table with tied-up capital and recommended discount tiers
  - "Apply Discount" action button (bulk markdown)
  - Smart Reorder Suggestions with urgency badges and estimated cost
  - Intelligence Charts:
    * Sales velocity trend (30-day)
    * Fastest-selling products bar
    * Category velocity comparison
    * Inventory turnover ratios
    * Gross margin by product and category
    * Margin trend line (14-day)
    * Stock availability breakdown
    * Out-of-stock and low-stock item lists

================================================================================
8. ELECTRON DESKTOP APPLICATION
================================================================================

File: electron/src/main.ts

The Electron wrapper makes InsightCart a native desktop app:

Startup sequence:
  1. Check if backend is already running on port 4000 (GET /api/health)
  2. In dev mode: Wait up to 10 seconds for the dev server
  3. In production mode: Spawn backend as a child process (node dist/server.js)
  4. Create BrowserWindow (1440x900, min 1200x750, dark background #0f172a)
  5. In dev: Load http://localhost:5173 (Vite), open DevTools
  6. In prod: Load frontend/dist/index.html
  7. On window close: Kill backend child process

IPC handlers:
  - print-page: Trigger browser print dialog
  - get-version: Return Electron app version
  - open-external: Open URLs in system browser

Window settings:
  - Menu bar hidden for clean app appearance
  - Context isolation enabled, node integration disabled (security)

================================================================================
9. SEEDED DATA SUMMARY
================================================================================

The database comes pre-seeded with realistic demo data:

USERS (3):
  admin / admin123 — System Administrator (full access)
  manager / manager123 — Store Operations Manager (view analytics)
  cashier / cashier123 — Front Desk Cashier (billing only)

CUSTOMERS (11):
  Named Indian customers (Aarav Sharma, Priya Patel, etc.) + Walk-in customer

PRODUCTS (97 across 11 categories):
  Original 27 curated products + 70 additional diverse SKUs
  Categories: Groceries, Snacks & Beverages, Stationery, Electronics,
  Personal Care, Beverages, Clothing, Grocery, Health & Wellness,
  Home & Kitchen, Household Essentials

  Notable product scenarios:
    - Fast movers: Bread, Milk, Soda, Notebook, Ball Pen, USB Cable, Potato Chips
    - Low stock: Basmati Rice (stock: 4, reorder: 15), Olive Oil (stock: 2, reorder: 10),
                 Wireless Mouse (stock: 3, reorder: 12)
    - Dead stock: Laser Pointer Pen, Vintage Cassette Adapter, Specialty Herbal Tea
                  (all with 0 sales in past 30 days)

SALES (74 transactions, 123 line items):
  Date range: Starting from October 2026
  Total revenue: ~₹68,617.36
  Payment methods: cash, card, upi

INVENTORY TRANSACTIONS (221 records):
  Types: SALE (from billing), RESTOCK, ADJUSTMENT

================================================================================
10. KEY BUSINESS LOGIC & FORMULAS
================================================================================

10.1 POS BILLING FORMULA
  subtotal = Σ(selling_price × quantity) for all cart items
  discount_amount = subtotal × (discount_rate / 100)
  taxable_amount = subtotal - discount_amount
  tax_amount = taxable_amount × (tax_rate / 100)    [default tax_rate = 12% GST]
  total_amount = taxable_amount + tax_amount

10.2 GROSS PROFIT MARGIN
  gross_profit = total_revenue - total_COGS
  margin_percent = (gross_profit / total_revenue) × 100
  Where COGS = Σ(unit_cost_price × quantity) from sale_items

10.3 INVENTORY TURNOVER RATIO
  turnover_ratio = (annualized_COGS) / current_inventory_cost
  annualized_COGS = monthly_COGS × 12
  current_inventory_cost = Σ(stock × cost_price) for active products

10.4 DAYS TO STOCKOUT
  daily_velocity = sales_last_7_days / 7
  days_to_stockout = current_stock / daily_velocity
  (If velocity = 0, days_to_stockout = -1 meaning no demand)

10.5 DEAD STOCK CAPITAL
  capital_tied_up = stock × cost_price
  days_since_last_sale = julianday('now') - julianday(MAX(sale.created_at))

10.6 REORDER QUANTITY
  target_stock = max(reorder_level × 2, ceil(daily_velocity × 14))
  suggested_reorder_qty = max(reorder_level, target_stock - current_stock)
  estimated_cost = suggested_reorder_qty × cost_price

================================================================================
11. UI DESIGN & THEME
================================================================================

Design System: Tailwind CSS dark-mode-first
  Primary Background: #0f172a (slate-900)
  Card Background: #1e293b (slate-800)
  Text Primary: #f1f5f9 (slate-100)
  Text Secondary: #94a3b8 (slate-400)
  Accent/Success: #10b981 (emerald-500)
  Warning: #f59e0b (amber-500)
  Danger: #ef4444 (red-500)
  Info: #3b82f6 (blue-500)

Chart Color Palette (Recharts):
  ['#10b981', '#3b82f6', '#8b5cf6', '#f59e0b', '#ec4899', '#06b6d4', '#14b8a6', '#f43f5e']

Custom Tooltip Style:
  Background: #090d16, Border: #334155, text white, 12px, rounded-xl

================================================================================
12. CURRENCY & LOCALE
================================================================================

Currency: Indian Rupee (₹ / INR)
Tax System: GST (Goods and Services Tax), default rate 12%
Invoice Format: INV-YYYYMM-NNNN (e.g., INV-202610-0042)
Date Format: ISO 8601 strings (YYYY-MM-DDTHH:mm:ss) stored in SQLite
Phone Format: Indian 10-digit (+91 prefix)
Locale: en-IN for number formatting

================================================================================
13. HOW TO RUN THE PROJECT
================================================================================

Prerequisites: Node.js v22.5+ (required for native node:sqlite module)

Step 1: Install dependencies
  cd "MINOR PROJECT"
  npm install          # or cd backend && npm install && cd ../frontend && npm install

Step 2: Seed the database (first time only)
  cd backend
  npm run seed

Step 3: Start backend
  cd backend
  npm run dev          # Starts on http://localhost:4000

Step 4: Start frontend (separate terminal)
  cd frontend
  npm run dev          # Starts on http://localhost:5173

Step 5 (optional): Run as Electron desktop app
  cd electron
  npm start

Access: Open http://localhost:5173 in a browser
Login: admin / admin123

================================================================================
14. KEY FILE SIZES & COMPLEXITY
================================================================================

Largest files by business logic:
  DashboardPage.tsx          — 1148 lines (most complex UI page)
  RecommendationService.ts   — 462 lines (intelligence charts + all recommendation logic)
  SaleRepository.ts          — 661 lines (all sales queries including analytics)
  api.ts (frontend)          — 313 lines (complete API client)
  useCartStore.ts            — 128 lines (POS cart state machine)
  BillingService.ts          — 187 lines (atomic checkout workflow)
  ForecastService.ts         — 81 lines (demand forecasting algorithm)
  HealthScoreService.ts      — 142 lines (4-pillar scoring system)
  PdfInvoiceService.ts       — 183 lines (PDF invoice layout)

================================================================================
15. RESEARCH PAPER CONTEXT
================================================================================

Title: "Insight Cart - AI Powered Retail Sales Intelligent System"
Paper sections: Abstract, Introduction, Related Work, Data Acquisition & Preprocessing,
System Architecture, Machine Learning, Implementation, Result & Performance,
Discussion, Conclusion, References (8 citations)

The paper has been enhanced with:
  - 7 publication-quality figures (300 DPI PNGs in research paper/figures/)
  - 8 IEEE-format tables covering system comparison, schema, model benchmarks,
    tech stack, health score rubric, latency benchmarks, dead stock recovery,
    and operational impact assessment

================================================================================
END OF DOCUMENT
================================================================================

This document was auto-generated from the complete source code analysis of the
InsightCart project. Every service, algorithm, database table, API endpoint,
frontend page, type definition, and business formula has been documented from
the actual codebase — not from assumptions or documentation alone.
