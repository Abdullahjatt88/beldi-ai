/**
 * Beldi AI - Database Configuration & Connection Helper (db.js)
 * Supports MariaDB, MySQL, and SQLite fallback.
 * Loads configuration from db.json or environment variables.
 */

import fs from 'fs';
import path from 'path';

// Default configuration with environment fallbacks
export const defaultDbConfig = {
  client: process.env.DB_CLIENT || 'mariadb',
  host: process.env.DB_HOST || process.env.MARIADB_HOST || process.env.MYSQL_HOST || 'localhost',
  port: Number(process.env.DB_PORT || process.env.MARIADB_PORT || process.env.MYSQL_PORT || 3306),
  user: process.env.DB_USER || process.env.MARIADB_USER || process.env.MYSQL_USER || 'root',
  password: process.env.DB_PASSWORD || process.env.MARIADB_PASSWORD || process.env.MYSQL_PASSWORD || '',
  database: process.env.DB_NAME || process.env.MARIADB_DATABASE || process.env.MYSQL_DATABASE || 'beldi_ai',
  connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 10),
  waitForConnections: true,
  queueLimit: 0,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
  charset: 'utf8mb4'
};

/**
 * Loads database configuration from db.json if present, merged with environment variables
 */
export function loadDatabaseConfig() {
  const jsonPath = path.join(process.cwd(), 'db.json');
  let config = { ...defaultDbConfig };

  if (fs.existsSync(jsonPath)) {
    try {
      const raw = fs.readFileSync(jsonPath, 'utf8');
      const parsed = JSON.parse(raw);
      config = { ...config, ...parsed };
    } catch (e) {
      console.warn('[db.js] Could not parse db.json, using default/env configuration');
    }
  }

  // Override with environment variables if explicitly set
  if (process.env.DB_HOST) config.host = process.env.DB_HOST;
  if (process.env.DB_USER) config.user = process.env.DB_USER;
  if (process.env.DB_PASSWORD) config.password = process.env.DB_PASSWORD;
  if (process.env.DB_NAME) config.database = process.env.DB_NAME;
  if (process.env.DB_PORT) config.port = Number(process.env.DB_PORT);

  return config;
}

export default loadDatabaseConfig();
