import path from 'path';
import os from 'os';
import dotenv from 'dotenv';

dotenv.config();

function getLocalIpAddress(): string {
  try {
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
      for (const iface of interfaces[name] || []) {
        // Find first non-internal IPv4 (LAN IP)
        if (iface.family === 'IPv4' && !iface.internal) {
          return iface.address;
        }
      }
    }
  } catch {
    // fallback
  }
  return 'localhost';
}

const localIp = getLocalIpAddress();
const frontendPort = process.env.FRONTEND_PORT || '5173';

export const config = {
  port: parseInt(process.env.PORT || '4000', 10),
  jwtSecret: process.env.JWT_SECRET || 'insightcart-jwt-secret-key-production-2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',
  dbPath: process.env.DB_PATH || path.resolve(__dirname, '../../../database/retailiq.db'),
  schemaPath: process.env.SCHEMA_PATH || path.resolve(__dirname, '../../../database/schema.sql'),
  corsOrigin: process.env.CORS_ORIGIN || '*',
  // Public base URL for customer QR code scanning (falls back to local LAN IP for phones on same Wi-Fi)
  publicBaseUrl: process.env.PUBLIC_URL || `http://${localIp}:${frontendPort}`,
  localIp
};
