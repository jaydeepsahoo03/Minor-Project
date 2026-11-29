import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { db } from './index';
import { config } from '../config';

export function initializeDatabase(): void {
  try {
    let schemaSql = '';
    if (fs.existsSync(config.schemaPath)) {
      schemaSql = fs.readFileSync(config.schemaPath, 'utf8');
    } else {
      const fallbackPath = path.resolve(__dirname, '../../../../database/schema.sql');
      if (fs.existsSync(fallbackPath)) {
        schemaSql = fs.readFileSync(fallbackPath, 'utf8');
      } else {
        throw new Error(`Schema file not found at ${config.schemaPath} or ${fallbackPath}`);
      }
    }

    db.exec(schemaSql);

    // Apply incremental schema migrations safely for existing SQLite tables
    try {
      const userColumns = db.prepare('PRAGMA table_info(users)').all() as Array<{ name: string }>;
      const userColNames = new Set(userColumns.map(c => c.name));

      if (!userColNames.has('email')) {
        db.exec('ALTER TABLE users ADD COLUMN email TEXT;');
      }
      if (!userColNames.has('phone')) {
        db.exec('ALTER TABLE users ADD COLUMN phone TEXT;');
      }
      if (!userColNames.has('profile_picture')) {
        db.exec('ALTER TABLE users ADD COLUMN profile_picture TEXT;');
      }
      if (!userColNames.has('reset_token')) {
        db.exec('ALTER TABLE users ADD COLUMN reset_token TEXT;');
      }
      if (!userColNames.has('reset_token_expires')) {
        db.exec('ALTER TABLE users ADD COLUMN reset_token_expires DATETIME;');
      }

      // Populate default email & phone if empty
      db.prepare("UPDATE users SET email = 'admin@insightcart.local', phone = '+91 98765 43210' WHERE username = 'admin' AND (email IS NULL OR email = '')").run();
      db.prepare("UPDATE users SET email = 'manager@insightcart.local', phone = '+91 98765 43211' WHERE username = 'manager' AND (email IS NULL OR email = '')").run();
      db.prepare("UPDATE users SET email = 'cashier@insightcart.local', phone = '+91 98765 43212' WHERE username = 'cashier' AND (email IS NULL OR email = '')").run();
    } catch (migErr) {
      console.warn('User table migration warning:', migErr);
    }

    try {
      const saleColumns = db.prepare('PRAGMA table_info(sales)').all() as Array<{ name: string }>;
      const saleColNames = new Set(saleColumns.map(c => c.name));

      if (!saleColNames.has('receipt_token')) {
        db.exec('ALTER TABLE sales ADD COLUMN receipt_token TEXT;');
        db.exec('CREATE INDEX IF NOT EXISTS idx_sales_receipt_token ON sales(receipt_token);');
      }

      // Generate receipt_token for existing sales missing it
      const missingSales = db.prepare('SELECT id FROM sales WHERE receipt_token IS NULL OR receipt_token = \'\'').all() as Array<{ id: number }>;
      const updateTokenStmt = db.prepare('UPDATE sales SET receipt_token = ? WHERE id = ?');
      for (const s of missingSales) {
        const token = crypto.randomBytes(16).toString('hex');
        updateTokenStmt.run(token, s.id);
      }
    } catch (migErr) {
      console.warn('Sale table migration warning:', migErr);
    }

    console.log('Database tables, columns and indexes verified successfully.');

    // Ensure all 70 expansion SKUs exist in catalog (Idempotent: safe to run multiple times)
    const { ensureAll70Skus } = require('./seedNewSkus');
    ensureAll70Skus();
  } catch (error) {
    console.error('Failed to initialize database schema:', error);
    throw error;
  }
}
