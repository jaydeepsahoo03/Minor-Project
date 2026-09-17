# RetailIQ - Setup & Run Guide

## Quick Start (Single Command)

### 1. Install all dependencies across monorepo
```bash
npm run setup
```
This runs `npm install` across root, backend, frontend, and electron.

### 2. Seed Database
```bash
npm run seed
```
Creates `retailiq.db` with SQLite schemas and pre-populates users, categories, products, past sales, and inventory logs.

### 3. Start Development Server
```bash
# Web-only (Runs Backend at :4000 and Frontend at :5173 concurrently)
npm run dev:web

# Desktop Electron (Runs Backend, Frontend, and opens Electron Desktop Window)
npm run dev
```

---

## Default Login Credentials

| Role | Username | Password |
|---|---|---|
| **Admin** | `admin` | `admin123` |
| **Manager** | `manager` | `manager123` |
| **Cashier** | `cashier` | `cashier123` |

*Note: The login screen also features 1-click Quick Demo role switcher buttons for effortless evaluation.*

---

## Monorepo Scripts

- `npm run setup`: Installs dependencies across all workspaces
- `npm run seed`: Initializes the SQLite database with seed data
- `npm run dev:web`: Starts backend + frontend for browser access
- `npm run dev`: Starts backend + frontend + Electron desktop window
- `npm run build`: Compiles frontend and backend for production
- `npm run dist`: Packages Windows executable (`RetailIQ.exe`) using electron-builder
