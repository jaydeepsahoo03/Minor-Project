import fs from 'fs';
import path from 'path';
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
    console.log('Database tables and indexes verified successfully.');
  } catch (error) {
    console.error('Failed to initialize database schema:', error);
    throw error;
  }
}
