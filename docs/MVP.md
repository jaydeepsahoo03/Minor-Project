# RetailIQ MVP

## Goal
Build a functional desktop application demonstrating billing, inventory management, sales analytics, and business intelligence.

## MVP Features

### Authentication
- Login
- Logout

### Product Management
- Add Product
- Edit Product
- Delete Product
- Search Product

Fields:
- Name
- Category
- Cost Price
- Selling Price
- Stock
- Reorder Level

### Inventory Management
- View inventory
- Adjust stock
- Inventory history

### Billing System
- Product search
- Add to cart
- Quantity management
- GST calculation
- Discount support
- Invoice generation
- PDF invoices

### Automatic Inventory Updates
When a bill is generated:
- Create sale record
- Create sale item records
- Reduce stock
- Create inventory transaction

### Dashboard
Display:
- Today's Sales
- Revenue
- Profit
- Orders
- Low Stock Products

### Reports
- Sales Report
- Inventory Report
- Profit Report

### Low Stock Detection
Rule:
Current Stock < Reorder Level

### Dead Stock Detection
Rule:
No sales in last 30 days

### Demand Forecasting
Method:
7-Day Moving Average

### Smart Reorder Recommendation
Rule:
Forecast Demand > Current Stock

### Retail Health Score
Generate score based on:
- Sales
- Inventory
- Profitability
- Stock Availability

## MVP Screens
1. Login
2. Dashboard
3. Products
4. Inventory
5. Billing
6. Reports
7. Recommendations

## Excluded from MVP
- AI Chat Assistant
- Multi-store support
- Supplier management
- WhatsApp bills
- Advanced machine learning
- Barcode scanner integration

## MVP Success Criteria
User can:
- Manage products
- Manage inventory
- Generate bills
- Update inventory automatically
- View dashboard analytics
- Receive reorder recommendations