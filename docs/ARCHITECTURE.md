# RetailIQ Architecture

## System Architecture

Electron Desktop Application
↓
React Frontend
↓
Express Backend
↓
SQLite Database

## Folder Structure

RetailIQ/
├── electron/
├── frontend/
├── backend/
├── database/
└── docs/

## Frontend Stack

- React
- TypeScript
- Tailwind CSS
- React Router
- React Query
- Recharts
- Zustand

## Backend Stack

- Node.js
- Express
- TypeScript
- Zod Validation

## Database

SQLite

## Core Database Tables

### Users
- id
- username
- password_hash
- role

### Products
- id
- name
- sku
- category
- cost_price
- selling_price
- stock
- reorder_level

### Customers
- id
- name
- phone
- email

### Sales
- id
- customer_id
- total_amount
- tax
- discount
- payment_method

### SaleItems
- id
- sale_id
- product_id
- quantity
- unit_price
- total_price

### InventoryTransactions
- id
- product_id
- type
- quantity
- reference_id

## Business Rules

### Inventory Deduction

When a bill is generated:

New Stock = Current Stock - Quantity Sold

### Inventory Validation

Inventory cannot become negative.

### Transaction Logging

Every stock change creates an inventory transaction record.

### Billing Workflow

1. Validate stock
2. Create sale
3. Create sale items
4. Update inventory
5. Create inventory transaction
6. Generate invoice

## API Modules

### Authentication
/api/auth

### Products
/api/products

### Inventory
/api/inventory

### Sales
/api/sales

### Dashboard
/api/dashboard

### Forecasting
/api/forecast

### Recommendations
/api/recommendations

## Forecasting

Version 1:

7-Day Moving Average

Forecast =
Average of last 7 days sales

## Recommendation Engine

### Low Stock
Stock < Reorder Level

### Dead Stock
No sales in 30 days

### Reorder Suggestion
Forecast Demand > Current Stock

## Desktop Packaging

Electron generates:

RetailIQ.exe

Target:
Windows 10+
Windows 11