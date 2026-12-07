import mysql, { type Pool } from "mysql2/promise";

interface MysqlGlobalCache {
  pool: Pool | null;
  schemaPromise: Promise<void> | null;
}

declare global {
  var mysqlCache: MysqlGlobalCache | undefined;
}

const cached: MysqlGlobalCache = globalThis.mysqlCache ?? {
  pool: null,
  schemaPromise: null,
};

globalThis.mysqlCache = cached;

interface MysqlConnectionSettings {
  uri?: string;
  host?: string;
  port?: number;
  user?: string;
  password?: string;
  database: string;
  ssl?: {
    minVersion: "TLSv1.2";
    rejectUnauthorized: boolean;
  };
}

function resolveSslOptions(hostname: string) {
  const sslEnabled =
    process.env.MYSQL_SSL === "true" ||
    hostname.endsWith(".tidbcloud.com");

  return sslEnabled
    ? { minVersion: "TLSv1.2" as const, rejectUnauthorized: true }
    : undefined;
}

function getMysqlSettings(): MysqlConnectionSettings {
  const databaseUrl = process.env.DATABASE_URL;
  if (databaseUrl) {
    const parsed = new URL(databaseUrl);
    const database = parsed.pathname.replace(/^\//, "");
    if (!database) {
      throw new Error(
        "DATABASE_URL must include a database name (e.g. mysql://user:pass@host:3306/todo_assignment)."
      );
    }
    return {
      uri: databaseUrl,
      database,
      ssl: resolveSslOptions(parsed.hostname),
    };
  }

  const host = process.env.MYSQL_HOST ?? "127.0.0.1";
  const rawPort = Number(process.env.MYSQL_PORT ?? "3306");
  const port = Number.isNaN(rawPort) ? 3306 : rawPort;
  const user = process.env.MYSQL_USER;
  const password = process.env.MYSQL_PASSWORD ?? "";
  const database = process.env.MYSQL_DATABASE;

  if (!user || !database) {
    throw new Error(
      "MySQL configuration is incomplete. Set MYSQL_USER and MYSQL_DATABASE (or DATABASE_URL) in .env.local."
    );
  }

  return {
    host,
    port,
    user,
    password,
    database,
    ssl: resolveSslOptions(host),
  };
}

async function ensureDatabaseExists(
  settings: MysqlConnectionSettings
): Promise<void> {
  const bootstrapConnection = settings.uri
    ? await mysql.createConnection({
        uri: (() => {
          const urlWithoutDb = new URL(settings.uri);
          urlWithoutDb.pathname = "/";
          return urlWithoutDb.toString();
        })(),
        ssl: settings.ssl,
      })
    : await mysql.createConnection({
        host: settings.host,
        port: settings.port,
        user: settings.user,
        password: settings.password,
        ssl: settings.ssl,
      });

  try {
    await bootstrapConnection.query(
      `CREATE DATABASE IF NOT EXISTS ${mysql.escapeId(settings.database)}`
    );
  } finally {
    await bootstrapConnection.end();
  }
}

function createMysqlPool(settings: MysqlConnectionSettings): Pool {
  if (settings.uri) {
    return mysql.createPool({
      uri: settings.uri,
      ssl: settings.ssl,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    });
  }

  return mysql.createPool({
    host: settings.host,
    port: settings.port,
    user: settings.user,
    password: settings.password,
    database: settings.database,
    ssl: settings.ssl,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  });
}

const USERS_TABLE_SQL = `CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
)`;

const TODOS_TABLE_SQL = `CREATE TABLE IF NOT EXISTS todos (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  title VARCHAR(200) NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_todos_user_created (user_id, created_at),
  CONSTRAINT fk_todos_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
)`;

function isUnknownDatabaseError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) {
    return false;
  }
  const mysqlError = error as { code?: unknown; errno?: unknown };
  return mysqlError.code === "ER_BAD_DB_ERROR" || mysqlError.errno === 1049;
}

/**
 * Returns a shared MySQL connection pool and ensures the database and users table exist.
 */
export async function getDbPool(): Promise<Pool> {
  const settings = getMysqlSettings();

  if (!cached.schemaPromise) {
    cached.schemaPromise = (async () => {
      if (!cached.pool) {
        cached.pool = createMysqlPool(settings);
      }

      try {
        await cached.pool.query(USERS_TABLE_SQL);
        await cached.pool.query(TODOS_TABLE_SQL);
      } catch (error) {
        if (!isUnknownDatabaseError(error)) {
          throw error;
        }
        await ensureDatabaseExists(settings);
        await cached.pool.query(USERS_TABLE_SQL);
        await cached.pool.query(TODOS_TABLE_SQL);
      }
    })().catch((error) => {
      cached.schemaPromise = null;
      throw error;
    });
  }

  await cached.schemaPromise;
  if (!cached.pool) {
    cached.pool = createMysqlPool(settings);
  }
  return cached.pool;
}
