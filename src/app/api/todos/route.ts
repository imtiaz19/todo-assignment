import { NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { validateTodoTitle } from "@/lib/validation";
import { createTodoForUser, listTodosByUser } from "@/models/Todo";

export async function GET() {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const todos = await listTodosByUser(userId);
    return NextResponse.json({ todos }, { status: 200 });
  } catch (error) {
    console.error("List todos error:", error);
    return NextResponse.json(
      { error: "Unable to load todos right now." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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

  const { title, error } = validateTodoTitle(body);
  if (!title) {
    return NextResponse.json(
      { error: error ?? "Todo title is required." },
      { status: 400 }
    );
  }

  try {
    const todo = await createTodoForUser(userId, title);
    return NextResponse.json({ todo }, { status: 201 });
  } catch (error) {
    console.error("Create todo error:", error);
    return NextResponse.json(
      { error: "Unable to create todo right now." },
      { status: 500 }
    );
  }
}

