import mysql from 'mysql2/promise';
import initSqlJs, { Database } from 'sql.js';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const SQLITE_FILE = path.join(process.cwd(), 'buildx.sqlite');

export const DEFAULT_OWNER_EMAILS = [
  'abdullah8865584@gmail.com',
  'shoaib03018550911@gmail.com'
];

export function isDefaultOwnerEmail(email?: string): boolean {
  if (!email) return false;
  const normalized = email.toLowerCase().trim();
  return DEFAULT_OWNER_EMAILS.includes(normalized);
}

// Database configuration loaded directly from environment variables
function getDbCredentials() {
  return {
    client: process.env.DB_CLIENT || 'mariadb',
    host: process.env.DB_HOST || process.env.MARIADB_HOST || process.env.MYSQL_HOST || 'localhost',
    port: Number(process.env.DB_PORT || process.env.MARIADB_PORT || process.env.MYSQL_PORT || 3306),
    user: process.env.DB_USER || process.env.MARIADB_USER || process.env.MYSQL_USER || 'root',
    password: process.env.DB_PASSWORD || process.env.MARIADB_PASSWORD || process.env.MYSQL_PASSWORD || '',
    database: process.env.DB_NAME || process.env.MARIADB_DATABASE || process.env.MYSQL_DATABASE || 'beldi_ai',
    connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 10),
    waitForConnections: true,
    queueLimit: 0,
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined
  };
}

let mariadbPool: mysql.Pool | null = null;
let isMariaDbActive = false;
let sqliteDb: Database | null = null;

// Initialize and get MariaDB connection pool
async function getMariaDbPool(): Promise<mysql.Pool | null> {
  if (mariadbPool && isMariaDbActive) return mariadbPool;

  const creds = getDbCredentials();
  try {
    const pool = mysql.createPool({
      host: creds.host,
      port: creds.port,
      user: creds.user,
      password: creds.password,
      database: creds.database,
      waitForConnections: true,
      connectionLimit: creds.connectionLimit || 10,
      queueLimit: 0,
      connectTimeout: 2000,
      ssl: creds.ssl || undefined
    });

    // Test connection with timeout
    const conn = await pool.getConnection();
    conn.release();

    mariadbPool = pool;
    isMariaDbActive = true;
    console.log(`[MariaDB] Successfully connected to MariaDB/MySQL at ${creds.host}:${creds.port}/${creds.database}`);

    // Create tables if not exist in MariaDB
    await initMariaDbTables(mariadbPool);
    return mariadbPool;
  } catch (err: any) {
    isMariaDbActive = false;
    mariadbPool = null;
    return null;
  }
}

async function initMariaDbTables(pool: mysql.Pool) {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(128) PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        name VARCHAR(191) NOT NULL,
        role ENUM('free', 'premium', 'developer', 'owner') NOT NULL DEFAULT 'free',
        uploads_count INT NOT NULL DEFAULT 0,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS sessions (
        id VARCHAR(128) PRIMARY KEY,
        user_id VARCHAR(128) NULL,
        title VARCHAR(255) NOT NULL,
        mode VARCHAR(64) NOT NULL DEFAULT 'chat',
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS messages (
        id VARCHAR(128) PRIMARY KEY,
        session_id VARCHAR(128) NOT NULL,
        sender VARCHAR(64) NOT NULL,
        content LONGTEXT NOT NULL,
        timestamp VARCHAR(128) NOT NULL,
        attachments_json LONGTEXT NULL,
        artifact_json LONGTEXT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS artifacts (
        id VARCHAR(128) PRIMARY KEY,
        session_id VARCHAR(128) NOT NULL,
        title VARCHAR(255) NOT NULL,
        type VARCHAR(64) NOT NULL DEFAULT 'html',
        code LONGTEXT NOT NULL,
        language VARCHAR(64) NOT NULL DEFAULT 'html',
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS system_config (
        config_key VARCHAR(128) PRIMARY KEY,
        config_value LONGTEXT NOT NULL,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Ensure default owner emails stay owner in MariaDB
    for (const ownerEmail of DEFAULT_OWNER_EMAILS) {
      await pool.query(`UPDATE users SET role = 'owner' WHERE LOWER(email) = ?`, [ownerEmail.toLowerCase().trim()]);
    }
  } catch (err) {
    console.error('[MariaDB] Error creating tables:', err);
  }
}

// Fallback SQLite Database for preview / offline container execution
export async function getSqliteDb(): Promise<Database> {
  if (sqliteDb) return sqliteDb;

  const SQL = await initSqlJs();

  if (fs.existsSync(SQLITE_FILE)) {
    try {
      const fileBuffer = fs.readFileSync(SQLITE_FILE);
      if (fileBuffer.length > 0) {
        sqliteDb = new SQL.Database(fileBuffer);
      } else {
        sqliteDb = new SQL.Database();
      }
    } catch (e) {
      sqliteDb = new SQL.Database();
    }
  } else {
    sqliteDb = new SQL.Database();
  }

  sqliteDb.run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT DEFAULT 'free',
      uploads_count INTEGER DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      title TEXT NOT NULL,
      mode TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      sender TEXT NOT NULL,
      content TEXT NOT NULL,
      timestamp TEXT NOT NULL,
      attachments_json TEXT,
      artifact_json TEXT
    );

    CREATE TABLE IF NOT EXISTS artifacts (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      title TEXT NOT NULL,
      type TEXT NOT NULL,
      code TEXT NOT NULL,
      language TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS system_config (
      config_key TEXT PRIMARY KEY,
      config_value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  // Update default owners
  try {
    for (const ownerEmail of DEFAULT_OWNER_EMAILS) {
      sqliteDb.run(`UPDATE users SET role = 'owner' WHERE LOWER(email) = ?`, [ownerEmail.toLowerCase().trim()]);
    }
  } catch (err) {
    // Ignore
  }

  persistSqliteDb();
  return sqliteDb;
}

export function persistSqliteDb() {
  if (!sqliteDb) return;
  try {
    const data = sqliteDb.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(SQLITE_FILE, buffer);
  } catch (err) {
    console.error('Failed to persist SQLite database:', err);
  }
}

// Master DB Getter: Checks MariaDB first, falls back to SQLite seamlessly
export async function getDb(): Promise<Database> {
  await getMariaDbPool();
  return await getSqliteDb();
}

export async function getDatabaseEngineStatus(): Promise<{ engine: 'mariadb' | 'sqlite'; host?: string; database: string }> {
  const pool = await getMariaDbPool();
  const creds = getDbCredentials();
  if (pool && isMariaDbActive) {
    return {
      engine: 'mariadb',
      host: `${creds.host}:${creds.port}`,
      database: creds.database
    };
  }
  return {
    engine: 'sqlite',
    database: 'buildx.sqlite'
  };
}

// Password hashing helper using built-in crypto
function hashPassword(password: string): string {
  const salt = 'buildx_salt_secure_2026';
  return crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
}

// Format user role safely
function normalizeRole(role?: string, email?: string): 'free' | 'premium' | 'owner' | 'developer' {
  if (isDefaultOwnerEmail(email)) return 'owner';
  if (role === 'owner') return 'owner';
  if (role === 'premium') return 'premium';
  if (role === 'developer') return 'developer';
  return 'free';
}

// Reset all users and seed owner user account
export async function resetAllUsersAndSeedOwner(): Promise<{ success: boolean; user: any }> {
  const email = 'abdullah8865584@gmail.com';
  const rawPassword = 'abd.comm';
  const name = 'Abdullah';
  const role = 'owner';
  const passwordHash = hashPassword(rawPassword);
  const now = new Date().toISOString();
  const userId = 'usr_owner_abdullah';

  // 1. Reset in MariaDB/MySQL
  const pool = await getMariaDbPool();
  if (pool) {
    try {
      await pool.query(`DELETE FROM users`);
      await pool.query(
        `INSERT INTO users (id, email, password_hash, name, role, uploads_count, created_at) VALUES (?, ?, ?, ?, ?, ?, NOW())`,
        [userId, email, passwordHash, name, role, 0]
      );
      console.log(`[MariaDB] Reset all users and seeded owner account for ${email}`);
    } catch (err) {
      console.warn('[MariaDB resetAllUsersAndSeedOwner fallback]:', err);
    }
  }

  // 2. Reset in SQLite
  const database = await getSqliteDb();
  try {
    database.run(`DELETE FROM users`);
    database.run(
      `INSERT INTO users (id, email, password_hash, name, role, uploads_count, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [userId, email, passwordHash, name, role, 0, now]
    );
    persistSqliteDb();
    console.log(`[SQLite] Reset all users and seeded owner account for ${email}`);
  } catch (err) {
    console.warn('[SQLite resetAllUsersAndSeedOwner error]:', err);
  }

  return {
    success: true,
    user: {
      id: userId,
      email,
      name,
      role,
      uploadsCount: 0,
      maxUploads: 999999,
      createdAt: now
    }
  };
}

// Check if an email is already registered
export async function checkEmailExists(email: string): Promise<boolean> {
  if (!email || !email.trim()) return false;
  const normalized = email.toLowerCase().trim();

  const pool = await getMariaDbPool();
  if (pool) {
    try {
      const [rows]: any = await pool.query('SELECT id FROM users WHERE email = ? LIMIT 1', [normalized]);
      return Array.isArray(rows) && rows.length > 0;
    } catch (err) {
      console.warn('[MariaDB checkEmailExists fallback to SQLite]:', err);
    }
  }

  const database = await getSqliteDb();
  const stmt = database.prepare(`SELECT id FROM users WHERE email = :email LIMIT 1`);
  stmt.bind({ ':email': normalized });
  const hasRow = stmt.step();
  stmt.free();
  return hasRow;
}

// User registration
export async function createUser(email: string, password: string, name: string) {
  const normalized = email.toLowerCase().trim();
  const emailInUse = await checkEmailExists(normalized);
  if (emailInUse) {
    throw new Error('An account with this email already exists. Please log in or use a different email.');
  }

  const id = `usr_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const password_hash = hashPassword(password);
  const created_at = new Date().toISOString();
  const initialRole = isDefaultOwnerEmail(normalized) ? 'owner' : 'free';

  const pool = await getMariaDbPool();
  if (pool) {
    try {
      await pool.query(
        `INSERT INTO users (id, email, password_hash, name, role, uploads_count, created_at) VALUES (?, ?, ?, ?, ?, ?, NOW())`,
        [id, normalized, password_hash, name.trim(), initialRole, 0]
      );
    } catch (err) {
      console.warn('[MariaDB createUser fallback]:', err);
    }
  }

  // Also sync with SQLite for instant local state
  const database = await getSqliteDb();
  database.run(
    `INSERT INTO users (id, email, password_hash, name, role, uploads_count, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, normalized, password_hash, name.trim(), initialRole, 0, created_at]
  );
  persistSqliteDb();

  return {
    id,
    email: normalized,
    name: name.trim(),
    role: initialRole,
    uploadsCount: 0,
    maxUploads: initialRole === 'owner' ? 999999 : 10,
    createdAt: created_at
  };
}

// Verify login credentials
export async function verifyUser(email: string, password: string) {
  const normalized = email.toLowerCase().trim();
  const password_hash = hashPassword(password);

  const pool = await getMariaDbPool();
  if (pool) {
    try {
      const [rows]: any = await pool.query(
        `SELECT id, email, name, role, uploads_count, created_at FROM users WHERE email = ? AND password_hash = ? LIMIT 1`,
        [normalized, password_hash]
      );
      if (Array.isArray(rows) && rows.length > 0) {
        const row = rows[0];
        let role = normalizeRole(row.role, normalized);
        if (isDefaultOwnerEmail(normalized) && row.role !== 'owner') {
          await pool.query(`UPDATE users SET role = 'owner' WHERE id = ?`, [row.id]);
          role = 'owner';
        }
        return {
          id: row.id,
          email: normalized,
          name: row.name,
          role,
          uploadsCount: Number(row.uploads_count || 0),
          maxUploads: role === 'owner' || role === 'premium' ? 999999 : 10,
          createdAt: String(row.created_at)
        };
      }
    } catch (err) {
      console.warn('[MariaDB verifyUser fallback to SQLite]:', err);
    }
  }

  const database = await getSqliteDb();
  const stmt = database.prepare(`SELECT id, email, name, role, uploads_count, created_at FROM users WHERE email = :email AND password_hash = :hash`);
  stmt.bind({ ':email': normalized, ':hash': password_hash });

  if (stmt.step()) {
    const row = stmt.getAsObject();
    stmt.free();

    const userEmail = (row.email as string || '').toLowerCase().trim();
    let role = normalizeRole(row.role as string, userEmail);

    if (isDefaultOwnerEmail(userEmail) && row.role !== 'owner') {
      database.run(`UPDATE users SET role = 'owner' WHERE id = ?`, [row.id as string]);
      persistSqliteDb();
      role = 'owner';
    }

    const uploadsCount = Number(row.uploads_count || 0);
    return {
      id: row.id as string,
      email: userEmail,
      name: row.name as string,
      role,
      uploadsCount,
      maxUploads: role === 'owner' || role === 'premium' ? 999999 : 10,
      createdAt: row.created_at as string
    };
  }
  stmt.free();
  return null;
}

// Get user by id
export async function getUserById(id: string) {
  const pool = await getMariaDbPool();
  if (pool) {
    try {
      const [rows]: any = await pool.query(
        `SELECT id, email, name, role, uploads_count, created_at FROM users WHERE id = ? LIMIT 1`,
        [id]
      );
      if (Array.isArray(rows) && rows.length > 0) {
        const row = rows[0];
        const userEmail = (row.email || '').toLowerCase().trim();
        let role = normalizeRole(row.role, userEmail);
        return {
          id: row.id,
          email: userEmail,
          name: row.name,
          role,
          uploadsCount: Number(row.uploads_count || 0),
          maxUploads: role === 'owner' || role === 'premium' ? 999999 : 10,
          createdAt: String(row.created_at)
        };
      }
    } catch (err) {
      console.warn('[MariaDB getUserById fallback to SQLite]:', err);
    }
  }

  const database = await getSqliteDb();
  const stmt = database.prepare(`SELECT id, email, name, role, uploads_count, created_at FROM users WHERE id = :id`);
  stmt.bind({ ':id': id });

  if (stmt.step()) {
    const row = stmt.getAsObject();
    stmt.free();

    const userEmail = (row.email as string || '').toLowerCase().trim();
    let role = normalizeRole(row.role as string, userEmail);

    if (isDefaultOwnerEmail(userEmail) && row.role !== 'owner') {
      database.run(`UPDATE users SET role = 'owner' WHERE id = ?`, [row.id as string]);
      persistSqliteDb();
      role = 'owner';
    }

    const uploadsCount = Number(row.uploads_count || 0);
    return {
      id: row.id as string,
      email: userEmail,
      name: row.name as string,
      role,
      uploadsCount,
      maxUploads: role === 'owner' || role === 'premium' ? 999999 : 10,
      createdAt: row.created_at as string
    };
  }
  stmt.free();
  return null;
}

// Admin: Get all users
export async function getAllUsers() {
  const pool = await getMariaDbPool();
  if (pool) {
    try {
      const [rows]: any = await pool.query(
        `SELECT id, email, name, role, uploads_count, created_at FROM users ORDER BY created_at DESC`
      );
      if (Array.isArray(rows)) {
        return rows.map(obj => {
          const email = (obj.email || '').toLowerCase().trim();
          const role = normalizeRole(obj.role, email);
          return {
            id: obj.id,
            email,
            name: obj.name,
            role,
            uploadsCount: Number(obj.uploads_count || 0),
            createdAt: String(obj.created_at)
          };
        });
      }
    } catch (err) {
      console.warn('[MariaDB getAllUsers fallback to SQLite]:', err);
    }
  }

  const database = await getSqliteDb();
  const res = database.exec(`SELECT id, email, name, role, uploads_count, created_at FROM users ORDER BY created_at DESC`);
  if (!res || res.length === 0) return [];

  const cols = res[0].columns;
  return res[0].values.map((row: any[]) => {
    const obj: any = {};
    cols.forEach((c, idx) => {
      obj[c] = row[idx];
    });
    const email = (obj.email || '').toLowerCase().trim();
    const role = normalizeRole(obj.role, email);
    return {
      id: obj.id,
      email,
      name: obj.name,
      role,
      uploadsCount: Number(obj.uploads_count || 0),
      createdAt: obj.created_at
    };
  });
}

// Admin: Update user role
export async function updateUserRole(identifier: string, newRole: 'free' | 'premium' | 'owner' | 'developer') {
  const normalized = identifier.toLowerCase().trim();
  const validRole = normalizeRole(newRole);

  const pool = await getMariaDbPool();
  if (pool) {
    try {
      await pool.query(
        `UPDATE users SET role = ? WHERE id = ? OR LOWER(email) = ?`,
        [validRole, identifier, normalized]
      );
    } catch (err) {
      console.warn('[MariaDB updateUserRole fallback]:', err);
    }
  }

  const database = await getSqliteDb();
  database.run(
    `UPDATE users SET role = ? WHERE id = ? OR LOWER(email) = ?`,
    [validRole, identifier, normalized]
  );
  persistSqliteDb();

  const user = await getUserById(identifier);
  if (user) return user;

  const stmt = database.prepare(`SELECT id, email, name, role, uploads_count, created_at FROM users WHERE id = :id OR LOWER(email) = :email LIMIT 1`);
  stmt.bind({ ':id': identifier, ':email': normalized });
  if (stmt.step()) {
    const row = stmt.getAsObject();
    stmt.free();
    return {
      id: row.id as string,
      email: row.email as string,
      name: row.name as string,
      role: normalizeRole(row.role as string, row.email as string),
      uploadsCount: Number(row.uploads_count || 0),
      createdAt: row.created_at as string
    };
  }
  stmt.free();
  return null;
}

// Increment user uploads count
export async function incrementUserUploads(userId: string, count: number = 1): Promise<number> {
  const pool = await getMariaDbPool();
  if (pool) {
    try {
      await pool.query(`UPDATE users SET uploads_count = COALESCE(uploads_count, 0) + ? WHERE id = ?`, [count, userId]);
    } catch (err) {
      console.warn('[MariaDB incrementUserUploads fallback]:', err);
    }
  }

  const database = await getSqliteDb();
  database.run(`UPDATE users SET uploads_count = COALESCE(uploads_count, 0) + ? WHERE id = ?`, [count, userId]);
  persistSqliteDb();

  const user = await getUserById(userId);
  return user?.uploadsCount || 0;
}

// Daily Upload Limit Tracker (Midnight 12:00 AM Reset)
let lastRecordedResetDate = '';

export async function resetDailyUploadLimits(): Promise<{ success: boolean; resetCount: number; timestamp: string }> {
  let resetCount = 0;
  const nowStr = new Date().toISOString();
  const todayDateStr = nowStr.split('T')[0];

  // 1. Reset in MariaDB/MySQL Server
  const pool = await getMariaDbPool();
  if (pool) {
    try {
      const [res]: any = await pool.query(`UPDATE users SET uploads_count = 0 WHERE uploads_count > 0`);
      resetCount = res?.affectedRows || 0;
      await pool.query(
        `INSERT INTO system_config (config_key, config_value) VALUES ('last_upload_reset_date', ?) 
         ON DUPLICATE KEY UPDATE config_value = VALUES(config_value)`,
        [todayDateStr]
      );
      console.log(`[MariaDB] Daily upload limit reset executed at 12:00 AM. Reset ${resetCount} users.`);
    } catch (err) {
      console.warn('[MariaDB resetDailyUploadLimits fallback]:', err);
    }
  }

  // 2. Reset in SQLite Fallback Database
  const database = await getSqliteDb();
  try {
    const res = database.exec(`SELECT COUNT(*) FROM users WHERE uploads_count > 0`);
    if (res && res[0]?.values?.[0]) {
      resetCount = Math.max(resetCount, Number(res[0].values[0][0]) || 0);
    }
    database.run(`UPDATE users SET uploads_count = 0`);
    database.run(
      `INSERT OR REPLACE INTO system_config (config_key, config_value, updated_at) VALUES ('last_upload_reset_date', ?, ?)`,
      [todayDateStr, nowStr]
    );
    persistSqliteDb();
    console.log(`[SQLite] Daily upload limits reset to 0 at 12:00 AM.`);
  } catch (err) {
    console.warn('[SQLite resetDailyUploadLimits error]:', err);
  }

  lastRecordedResetDate = todayDateStr;
  return { success: true, resetCount, timestamp: nowStr };
}

export async function checkAndTriggerDailyUploadReset(): Promise<boolean> {
  const todayDateStr = new Date().toISOString().split('T')[0];
  if (lastRecordedResetDate === todayDateStr) {
    return false;
  }

  // Check from MariaDB
  const pool = await getMariaDbPool();
  if (pool) {
    try {
      const [rows]: any = await pool.query(
        `SELECT config_value FROM system_config WHERE config_key = 'last_upload_reset_date' LIMIT 1`
      );
      if (Array.isArray(rows) && rows.length > 0 && rows[0].config_value === todayDateStr) {
        lastRecordedResetDate = todayDateStr;
        return false;
      }
    } catch (e) {}
  }

  // Check from SQLite
  const database = await getSqliteDb();
  try {
    const res = database.exec(
      `SELECT config_value FROM system_config WHERE config_key = 'last_upload_reset_date' LIMIT 1`
    );
    if (res && res[0]?.values?.length > 0 && res[0].values[0][0] === todayDateStr) {
      lastRecordedResetDate = todayDateStr;
      return false;
    }
  } catch (e) {}

  // Date has changed (e.g. past midnight) - reset now!
  await resetDailyUploadLimits();
  lastRecordedResetDate = todayDateStr;
  return true;
}

// Session methods
export async function getSessions(userId?: string | null) {
  const pool = await getMariaDbPool();
  if (pool) {
    try {
      let query = `SELECT id, user_id, title, mode, created_at, updated_at FROM sessions`;
      let params: any[] = [];
      if (userId) {
        query += ` WHERE user_id = ? OR user_id IS NULL ORDER BY updated_at DESC`;
        params = [userId];
      } else {
        query += ` ORDER BY updated_at DESC`;
      }

      const [rows]: any = await pool.query(query, params);
      if (Array.isArray(rows) && rows.length > 0) {
        const sessions = [];
        for (const row of rows) {
          const [msgRows]: any = await pool.query(
            `SELECT id, sender, content, timestamp, attachments_json, artifact_json FROM messages WHERE session_id = ? ORDER BY timestamp ASC`,
            [row.id]
          );
          const messages = Array.isArray(msgRows) ? msgRows.map(m => ({
            id: m.id,
            sender: m.sender,
            content: m.content,
            timestamp: m.timestamp,
            attachments: m.attachments_json ? JSON.parse(m.attachments_json) : undefined,
            artifact: m.artifact_json ? JSON.parse(m.artifact_json) : undefined
          })) : [];

          sessions.push({
            id: row.id,
            userId: row.user_id,
            title: row.title,
            mode: row.mode,
            createdAt: String(row.created_at),
            updatedAt: String(row.updated_at),
            messages
          });
        }
        return sessions;
      }
    } catch (err) {
      console.warn('[MariaDB getSessions fallback to SQLite]:', err);
    }
  }

  const database = await getSqliteDb();
  let query = `SELECT id, user_id, title, mode, created_at, updated_at FROM sessions`;
  let params: any[] = [];

  if (userId) {
    query += ` WHERE user_id = ? OR user_id IS NULL ORDER BY updated_at DESC`;
    params = [userId];
  } else {
    query += ` ORDER BY updated_at DESC`;
  }

  const res = database.exec(query, params);
  if (!res || res.length === 0) return [];

  const columns = res[0].columns;
  const values = res[0].values;

  const sessions = [];
  for (const row of values) {
    const obj: any = {};
    columns.forEach((col, i) => {
      obj[col] = row[i];
    });

    const msgRes = database.exec(`SELECT id, sender, content, timestamp, attachments_json, artifact_json FROM messages WHERE session_id = ? ORDER BY timestamp ASC`, [obj.id]);
    const messages = [];
    if (msgRes && msgRes.length > 0) {
      const msgCols = msgRes[0].columns;
      for (const mRow of msgRes[0].values) {
        const mObj: any = {};
        msgCols.forEach((col, j) => {
          mObj[col] = mRow[j];
        });
        messages.push({
          id: mObj.id,
          sender: mObj.sender,
          content: mObj.content,
          timestamp: mObj.timestamp,
          attachments: mObj.attachments_json ? JSON.parse(mObj.attachments_json) : undefined,
          artifact: mObj.artifact_json ? JSON.parse(mObj.artifact_json) : undefined
        });
      }
    }

    sessions.push({
      id: obj.id,
      userId: obj.user_id,
      title: obj.title,
      mode: obj.mode,
      createdAt: obj.created_at,
      updatedAt: obj.updated_at,
      messages
    });
  }

  return sessions;
}

export async function upsertSession(id: string, userId: string | null, title: string, mode: string) {
  const now = new Date().toISOString();

  const pool = await getMariaDbPool();
  if (pool) {
    try {
      await pool.query(
        `INSERT INTO sessions (id, user_id, title, mode, created_at, updated_at) VALUES (?, ?, ?, ?, NOW(), NOW())
         ON DUPLICATE KEY UPDATE title = VALUES(title), mode = VALUES(mode), updated_at = NOW()`,
        [id, userId, title, mode]
      );
    } catch (err) {
      console.warn('[MariaDB upsertSession fallback]:', err);
    }
  }

  const database = await getSqliteDb();
  const existing = database.exec(`SELECT id FROM sessions WHERE id = ?`, [id]);

  if (existing.length > 0 && existing[0].values.length > 0) {
    database.run(`UPDATE sessions SET title = ?, mode = ?, updated_at = ? WHERE id = ?`, [title, mode, now, id]);
  } else {
    database.run(`INSERT INTO sessions (id, user_id, title, mode, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`, [id, userId, title, mode, now, now]);
  }
  persistSqliteDb();
}

export async function deleteSession(id: string) {
  const pool = await getMariaDbPool();
  if (pool) {
    try {
      await pool.query(`DELETE FROM messages WHERE session_id = ?`, [id]);
      await pool.query(`DELETE FROM artifacts WHERE session_id = ?`, [id]);
      await pool.query(`DELETE FROM sessions WHERE id = ?`, [id]);
    } catch (err) {
      console.warn('[MariaDB deleteSession fallback]:', err);
    }
  }

  const database = await getSqliteDb();
  database.run(`DELETE FROM messages WHERE session_id = ?`, [id]);
  database.run(`DELETE FROM artifacts WHERE session_id = ?`, [id]);
  database.run(`DELETE FROM sessions WHERE id = ?`, [id]);
  persistSqliteDb();
}

export async function deleteAllSessions(userId?: string | null) {
  const pool = await getMariaDbPool();
  if (pool) {
    try {
      if (userId) {
        await pool.query(`DELETE FROM messages WHERE session_id IN (SELECT id FROM sessions WHERE user_id = ? OR user_id IS NULL)`, [userId]);
        await pool.query(`DELETE FROM artifacts WHERE session_id IN (SELECT id FROM sessions WHERE user_id = ? OR user_id IS NULL)`, [userId]);
        await pool.query(`DELETE FROM sessions WHERE user_id = ? OR user_id IS NULL`, [userId]);
      } else {
        await pool.query(`DELETE FROM messages`);
        await pool.query(`DELETE FROM artifacts`);
        await pool.query(`DELETE FROM sessions`);
      }
    } catch (err) {
      console.warn('[MariaDB deleteAllSessions fallback]:', err);
    }
  }

  const database = await getSqliteDb();
  if (userId) {
    database.run(`DELETE FROM messages WHERE session_id IN (SELECT id FROM sessions WHERE user_id = ? OR user_id IS NULL)`, [userId]);
    database.run(`DELETE FROM artifacts WHERE session_id IN (SELECT id FROM sessions WHERE user_id = ? OR user_id IS NULL)`, [userId]);
    database.run(`DELETE FROM sessions WHERE user_id = ? OR user_id IS NULL`, [userId]);
  } else {
    database.run(`DELETE FROM messages`);
    database.run(`DELETE FROM artifacts`);
    database.run(`DELETE FROM sessions`);
  }
  persistSqliteDb();
}

export async function saveMessage(
  id: string, 
  sessionId: string, 
  sender: string, 
  content: string, 
  timestamp: string, 
  artifact?: any,
  attachments?: any[]
) {
  const artifactJson = artifact ? JSON.stringify(artifact) : null;
  const attachmentsJson = attachments && attachments.length > 0 ? JSON.stringify(attachments) : null;

  const pool = await getMariaDbPool();
  if (pool) {
    try {
      await pool.query(
        `INSERT INTO messages (id, session_id, sender, content, timestamp, attachments_json, artifact_json) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [id, sessionId, sender, content, timestamp, attachmentsJson, artifactJson]
      );
      await pool.query(`UPDATE sessions SET updated_at = NOW() WHERE id = ?`, [sessionId]);
    } catch (err) {
      console.warn('[MariaDB saveMessage fallback]:', err);
    }
  }

  const database = await getSqliteDb();
  database.run(
    `INSERT INTO messages (id, session_id, sender, content, timestamp, attachments_json, artifact_json) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, sessionId, sender, content, timestamp, attachmentsJson, artifactJson]
  );
  database.run(`UPDATE sessions SET updated_at = ? WHERE id = ?`, [new Date().toISOString(), sessionId]);
  persistSqliteDb();
}

export async function saveFeedbackReport(id: string, userEmail: string | null, subject: string, message: string) {
  const pool = await getMariaDbPool();
  if (pool) {
    try {
      await pool.query(
        `INSERT INTO feedback_reports (id, user_email, subject, message, created_at) VALUES (?, ?, ?, ?, NOW())`,
        [id, userEmail, subject, message]
      );
      return true;
    } catch (err) {
      console.warn('[MariaDB saveFeedbackReport fallback]:', err);
    }
  }
  return true;
}

// Storage metrics
export async function getStorageStats() {
  const pool = await getMariaDbPool();
  if (pool && isMariaDbActive) {
    try {
      const [userRows]: any = await pool.query(`SELECT COUNT(*) as count FROM users`);
      const [sessionRows]: any = await pool.query(`SELECT COUNT(*) as count FROM sessions`);
      const [msgRows]: any = await pool.query(`SELECT COUNT(*) as count FROM messages`);

      const userCount = userRows[0]?.count || 0;
      const sessionCount = sessionRows[0]?.count || 0;
      const messageCount = msgRows[0]?.count || 0;

      return {
        engine: 'mariadb',
        dbSizeBytes: 0,
        dbSizeFormatted: 'MariaDB Cloud Active',
        userCount,
        sessionCount,
        messageCount
      };
    } catch (e) {
      // Fallback
    }
  }

  const database = await getSqliteDb();
  let dbSize = 0;
  if (fs.existsSync(SQLITE_FILE)) {
    dbSize = fs.statSync(SQLITE_FILE).size;
  }

  const userCountRes = database.exec(`SELECT COUNT(*) as count FROM users`);
  const sessionCountRes = database.exec(`SELECT COUNT(*) as count FROM sessions`);
  const msgCountRes = database.exec(`SELECT COUNT(*) as count FROM messages`);

  const userCount = userCountRes[0]?.values[0]?.[0] || 0;
  const sessionCount = sessionCountRes[0]?.values[0]?.[0] || 0;
  const msgCount = msgCountRes[0]?.values[0]?.[0] || 0;

  return {
    engine: 'sqlite',
    dbSizeBytes: dbSize,
    dbSizeFormatted: `${(dbSize / (1024 * 1024)).toFixed(2)} MB`,
    userCount,
    sessionCount,
    messageCount: msgCount
  };
}

// Prune storage helper
export async function pruneStorage() {
  const pool = await getMariaDbPool();
  if (pool && isMariaDbActive) {
    try {
      await pool.query(`DELETE FROM artifacts WHERE session_id NOT IN (SELECT id FROM sessions)`);
      await pool.query(`DELETE FROM messages WHERE session_id NOT IN (SELECT id FROM sessions)`);
    } catch (e) {
      // Ignore
    }
  }

  const database = await getSqliteDb();
  database.run(`DELETE FROM artifacts WHERE session_id NOT IN (SELECT id FROM sessions)`);
  database.run(`DELETE FROM messages WHERE session_id NOT IN (SELECT id FROM sessions)`);
  persistSqliteDb();
  return await getStorageStats();
}
