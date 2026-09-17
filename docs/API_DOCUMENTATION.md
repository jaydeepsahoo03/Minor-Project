# RetailIQ - API Documentation

RetailIQ Backend provides RESTful API endpoints organized by domain. Base URL: `http://localhost:4000/api`

---

## 1. Authentication (`/api/auth`)

### `POST /api/auth/login`
- **Request Body**:
  ```json
  {
    "username": "admin",
    "password": "admin123"
  }
  ```
- **Response**:
  ```json
  {
    "success": true,
    "token": "eyJhbGciOi...",
    "user": {
      "id": 1,
      "username": "admin",
      "fullName": "Administrator",
      "role": "admin"
    }
  }
  ```

### `GET /api/auth/me`
- **Headers**: `Authorization: Bearer <token>`
- **Response**: Current authenticated user details.

---

## 2. Products (`/api/products`)

### `GET /api/products`
- **Query Params**: `search`, `category`, `status` (`all` | `in_stock` | `low_stock` | `out_of_stock` | `dead_stock`)
- **Response**: Array of product objects including stock, reorder level, cost price, and selling price.

### `POST /api/products`
- **Request Body**:
  ```json
  {
    "name": "Organic Almond Milk 1L",
    "sku": "GR-ALM-001",
    "barcode": "8901234567890",
    "category": "Groceries",
    "costPrice": 120.00,
    "sellingPrice": 160.00,
    "stock": 25,
    "reorderLevel": 10,
    "unit": "Bottle"
  }
  ```

### `PUT /api/products/:id`
- Updates product details.

### `DELETE /api/products/:id`
- Soft-deletes or deactivates product.

---

## 3. Inventory (`/api/inventory`)

### `GET /api/inventory`
- Returns live stock levels, valuation, and status tags.

### `POST /api/inventory/adjust`
- **Request Body**:
  ```json
  {
    "productId": 4,
    "type": "RESTOCK",
    "quantityChange": 20,
    "reason": "Supplier shipment received"
  }
  ```
- **Action**: Updates product stock and automatically logs a record to `inventory_transactions`.

### `GET /api/inventory/transactions`
- **Query Params**: `productId`, `type`, `limit`, `offset`
- **Response**: Complete audit trail of stock modifications.

---

## 4. Sales & Billing (`/api/sales`)

### `POST /api/sales`
- **Request Body**:
  ```json
  {
    "customerId": 1,
    "customer": {
      "name": "Rajesh Kumar",
      "phone": "9876543210",
      "email": "rajesh@example.com"
    },
    "items": [
      { "productId": 1, "quantity": 2 },
      { "productId": 3, "quantity": 1 }
    ],
    "discountRate": 5.0,
    "taxRate": 12.0,
    "paymentMethod": "card",
    "notes": "Store counter sale"
  }
  ```
- **Atomic Billing Workflow**:
  1. Validates all cart items have `stock >= quantity` (rejects with error if stock is insufficient).
  2. Deducts product stock (`stock = stock - quantity`).
  3. Generates unique invoice number (e.g. `INV-202609-0042`).
  4. Inserts `sales` record.
  5. Inserts `sale_items` with historical cost and selling prices.
  6. Inserts `inventory_transactions` of type `SALE` for each item.
- **Response**: Created sale summary with calculated totals and invoice number.

### `GET /api/sales`
- **Query Params**: `startDate`, `endDate`, `customerId`, `page`, `limit`

### `GET /api/sales/:id`
- Returns full sale details with customer and line items.

### `GET /api/sales/:id/invoice-pdf`
- Generates and streams a professional, branded PDF invoice.

---

## 5. Dashboard (`/api/dashboard`)

### `GET /api/dashboard/stats`
- **Response**:
  - `todaySales`: Gross revenue for today
  - `todayProfit`: Gross profit for today
  - `todayOrders`: Order count for today
  - `lowStockCount`: Total active low-stock items
  - `salesTrend`: Daily sales over the past 7/30 days
  - `categorySales`: Revenue by category
  - `topProducts`: Top 5 bestsellers by quantity and revenue
  - `recentSales`: Most recent 5 transactions

---

## 6. Demand Forecasting (`/api/forecast`)

### `GET /api/forecast`
- **Algorithm**: 7-Day Moving Average
- **Response**: Product-by-product velocity, 7-day predicted demand, 14-day demand, and run-out horizon.

---

## 7. Recommendations & Intelligence (`/api/recommendations`)

### `GET /api/recommendations`
- **Low Stock Alerts**: `current_stock <= reorder_level`.
- **Dead Stock Detection**: Products with 0 units sold in the past 30 days. Includes capital tied up and suggested discount.
- **Smart Reorder Suggestions**: Products where `forecasted_7d_demand > current_stock`.

### `GET /api/recommendations/health-score`
- **Retail Health Score** (0 to 100):
  - **Sales Performance (30 pts)**
  - **Inventory Health (25 pts)**
  - **Profitability (25 pts)**
  - **Stock Availability (20 pts)**
- **Rating**: A+, A, B, C, D.

---

## 8. Reports (`/api/reports`)

### `GET /api/reports/sales`
- Date-filtered revenue, COGS, tax, and discount breakdown with line items.

### `GET /api/reports/inventory`
- Total valuation (cost price & retail price), stock turnover rate.

### `GET /api/reports/profit`
- Gross profit and margin % per category and per product.

### `GET /api/reports/export-csv`
- Generates downloadable CSV for any report type.
