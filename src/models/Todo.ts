import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { getDbPool } from "@/lib/mysql";

export interface TodoItem {
  id: number;
  userId: number;
  title: string;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
}

interface TodoRow extends RowDataPacket {
  id: number;
  user_id: number;
  title: string;
  completed: number | boolean;
  created_at: Date | string;
  updated_at: Date | string;
}

function toTodoItem(row: TodoRow): TodoItem {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    completed: Boolean(row.completed),
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

export async function listTodosByUser(userId: number): Promise<TodoItem[]> {
  const pool = await getDbPool();
  const [rows] = await pool.execute<TodoRow[]>(
    `SELECT id, user_id, title, completed, created_at, updated_at
     FROM todos
     WHERE user_id = ?
     ORDER BY id DESC`,
    [userId]
  );

  return rows.map(toTodoItem);
}

export async function findTodoByIdForUser(
  todoId: number,
  userId: number
): Promise<TodoItem | null> {
  const pool = await getDbPool();
  const [rows] = await pool.execute<TodoRow[]>(
    `SELECT id, user_id, title, completed, created_at, updated_at
     FROM todos
     WHERE id = ? AND user_id = ?
     LIMIT 1`,
    [todoId, userId]
  );

  const row = rows[0];
  return row ? toTodoItem(row) : null;
}

export async function createTodoForUser(
  userId: number,
  title: string
): Promise<TodoItem> {
  const pool = await getDbPool();
  const [result] = await pool.execute<ResultSetHeader>(
    "INSERT INTO todos (user_id, title, completed) VALUES (?, ?, FALSE)",
    [userId, title]
  );

  const created = await findTodoByIdForUser(result.insertId, userId);
  if (!created) {
    throw new Error("Created todo could not be loaded.");
  }
  return created;
}

export async function updateTodoForUser(
  todoId: number,
  userId: number,
  updates: { title?: string; completed?: boolean }
): Promise<TodoItem | null> {
  const setClauses: string[] = [];
  const params: Array<string | number | boolean> = [];

  if (typeof updates.title === "string") {
    setClauses.push("title = ?");
    params.push(updates.title);
  }
  if (typeof updates.completed === "boolean") {
    setClauses.push("completed = ?");
    params.push(updates.completed);
  }

  if (setClauses.length === 0) {
    return findTodoByIdForUser(todoId, userId);
  }

  params.push(todoId, userId);

  const pool = await getDbPool();
  const [result] = await pool.execute<ResultSetHeader>(
    `UPDATE todos SET ${setClauses.join(", ")} WHERE id = ? AND user_id = ?`,
    params
  );

  if (result.affectedRows === 0) {
    return null;
  }

  return findTodoByIdForUser(todoId, userId);
}

export async function deleteTodoForUser(
  todoId: number,
  userId: number
): Promise<boolean> {
  const pool = await getDbPool();
  const [result] = await pool.execute<ResultSetHeader>(
    "DELETE FROM todos WHERE id = ? AND user_id = ?",
    [todoId, userId]
  );

  return result.affectedRows > 0;
}

