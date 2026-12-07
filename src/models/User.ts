import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { getDbPool } from "@/lib/mysql";

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  createdAt: string;
}

export interface UserWithPassword extends PublicUser {
  password: string;
}

interface UserRow extends RowDataPacket {
  id: number;
  name: string;
  email: string;
  password?: string;
  created_at: Date | string;
}

function toPublicUser(row: UserRow): PublicUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

export async function userExistsByEmail(email: string): Promise<boolean> {
  const pool = await getDbPool();
  const [rows] = await pool.execute<RowDataPacket[]>(
    "SELECT 1 FROM users WHERE email = ? LIMIT 1",
    [email]
  );
  return rows.length > 0;
}

export async function findUserByEmailWithPassword(
  email: string
): Promise<UserWithPassword | null> {
  const pool = await getDbPool();
  const [rows] = await pool.execute<UserRow[]>(
    "SELECT id, name, email, password, created_at FROM users WHERE email = ? LIMIT 1",
    [email]
  );

  const row = rows[0];
  if (!row || typeof row.password !== "string") {
    return null;
  }

  return {
    ...toPublicUser(row),
    password: row.password,
  };
}

export async function findPublicUserById(
  id: number
): Promise<PublicUser | null> {
  const pool = await getDbPool();
  const [rows] = await pool.execute<UserRow[]>(
    "SELECT id, name, email, created_at FROM users WHERE id = ? LIMIT 1",
    [id]
  );

  const row = rows[0];
  return row ? toPublicUser(row) : null;
}

export async function createUser(input: {
  name: string;
  email: string;
  passwordHash: string;
}): Promise<{ id: number; name: string; email: string }> {
  const pool = await getDbPool();
  const [result] = await pool.execute<ResultSetHeader>(
    "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
    [input.name, input.email, input.passwordHash]
  );

  return {
    id: result.insertId,
    name: input.name,
    email: input.email,
  };
}

export function isDuplicateEmailError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) {
    return false;
  }
  const mysqlError = error as { code?: unknown; errno?: unknown };
  return mysqlError.code === "ER_DUP_ENTRY" || mysqlError.errno === 1062;
}
