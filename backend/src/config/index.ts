import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '4000', 10),
  jwtSecret: process.env.JWT_SECRET || 'retailiq-jwt-secret-key-production-2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',
  dbPath: process.env.DB_PATH || path.resolve(__dirname, '../../../database/retailiq.db'),
  schemaPath: process.env.SCHEMA_PATH || path.resolve(__dirname, '../../../database/schema.sql'),
  corsOrigin: process.env.CORS_ORIGIN || '*'
};
