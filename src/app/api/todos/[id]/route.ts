import { NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { validateTodoPatch } from "@/lib/validation";
import { deleteTodoForUser, updateTodoForUser } from "@/models/Todo";

function parseTodoId(rawId: string): number | null {
  const parsed = Number(rawId);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return null;
  }
  return parsed;
}

export async function PATCH(
  request: Request,
  context: RouteContext<"/api/todos/[id]">
) {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const todoId = parseTodoId(id);
  if (!todoId) {
    return NextResponse.json({ error: "Invalid todo ID." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const { data, error } = validateTodoPatch(body);
  if (!data) {
    return NextResponse.json(
      { error: error ?? "Invalid update fields." },
      { status: 400 }
    );
  }

  try {
    const updatedTodo = await updateTodoForUser(todoId, userId, data);
    if (!updatedTodo) {
      return NextResponse.json({ error: "Todo not found." }, { status: 404 });
    }
    return NextResponse.json({ todo: updatedTodo }, { status: 200 });
  } catch (err) {
    console.error("Update todo error:", err);
    return NextResponse.json(
      { error: "Unable to update todo right now." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: RouteContext<"/api/todos/[id]">
) {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const todoId = parseTodoId(id);
  if (!todoId) {
    return NextResponse.json({ error: "Invalid todo ID." }, { status: 400 });
  }

  try {
    const deleted = await deleteTodoForUser(todoId, userId);
    if (!deleted) {
      return NextResponse.json({ error: "Todo not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (err) {
    console.error("Delete todo error:", err);
    return NextResponse.json(
      { error: "Unable to delete todo right now." },
      { status: 500 }
    );
  }
}

