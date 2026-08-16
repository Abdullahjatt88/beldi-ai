/**
 * Beldi AI - Database Configuration & Connection Helper (db.js)
 * Supports MariaDB, MySQL, and SQLite fallback.
 * Loads configuration directly from environment variables (.env).
 */

// Default configuration with environment variable fallbacks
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
 * Loads database configuration from environment variables
 */
export function loadDatabaseConfig() {
  return {
    client: process.env.DB_CLIENT || defaultDbConfig.client,
    host: process.env.DB_HOST || process.env.MARIADB_HOST || process.env.MYSQL_HOST || defaultDbConfig.host,
    port: Number(process.env.DB_PORT || process.env.MARIADB_PORT || process.env.MYSQL_PORT || defaultDbConfig.port),
    user: process.env.DB_USER || process.env.MARIADB_USER || process.env.MYSQL_USER || defaultDbConfig.user,
    password: process.env.DB_PASSWORD || process.env.MARIADB_PASSWORD || process.env.MYSQL_PASSWORD || defaultDbConfig.password,
    database: process.env.DB_NAME || process.env.MARIADB_DATABASE || process.env.MYSQL_DATABASE || defaultDbConfig.database,
    connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || defaultDbConfig.connectionLimit),
    waitForConnections: true,
    queueLimit: 0,
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
    charset: 'utf8mb4'
  };
}

export default loadDatabaseConfig();
