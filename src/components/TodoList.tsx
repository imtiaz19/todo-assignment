"use client";

import { useState, type FormEvent } from "react";
import type { TodoItem } from "@/models/Todo";

type FilterMode = "all" | "active" | "completed";

interface TodoListProps {
  initialTodos: TodoItem[];
}

export function TodoList({ initialTodos }: TodoListProps) {
  const [todos, setTodos] = useState<TodoItem[]>(initialTodos);
  const [newTitle, setNewTitle] = useState("");
  const [filter, setFilter] = useState<FilterMode>("all");
  const [isCreating, setIsCreating] = useState(false);
  const [pendingIds, setPendingIds] = useState<number[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [error, setError] = useState<string | null>(null);

  const activeCount = todos.filter((todo) => !todo.completed).length;
  const completedCount = todos.length - activeCount;

  const visibleTodos = todos.filter((todo) => {
    if (filter === "active") return !todo.completed;
    if (filter === "completed") return todo.completed;
    return true;
  });

  function setItemPending(id: number, pending: boolean) {
    setPendingIds((prev) =>
      pending ? [...prev, id] : prev.filter((itemId) => itemId !== id)
    );
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) {
      setError("Please enter a todo title.");
      return;
    }

    setError(null);
    setIsCreating(true);

    try {
      const response = await fetch("/api/todos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: trimmed }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        todo?: TodoItem;
        error?: string;
      };

      if (!response.ok || !data.todo) {
        setError(data.error ?? "Unable to create todo.");
        return;
      }

      setTodos((prev) => [data.todo!, ...prev]);
      setNewTitle("");
    } catch {
      setError("Network error while creating todo.");
    } finally {
      setIsCreating(false);
    }
  }

  async function handleToggle(todo: TodoItem) {
    setError(null);
    setItemPending(todo.id, true);

    try {
      const response = await fetch(`/api/todos/${todo.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completed: !todo.completed }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        todo?: TodoItem;
        error?: string;
      };

      if (!response.ok || !data.todo) {
        setError(data.error ?? "Unable to update todo.");
        return;
      }

      setTodos((prev) =>
        prev.map((item) => (item.id === todo.id ? data.todo! : item))
      );
    } catch {
      setError("Network error while updating todo.");
    } finally {
      setItemPending(todo.id, false);
    }
  }

  function startEditing(todo: TodoItem) {
    setError(null);
    setEditingId(todo.id);
    setEditingTitle(todo.title);
  }

  function cancelEditing() {
    setEditingId(null);
    setEditingTitle("");
  }

  async function handleSaveEdit(todoId: number) {
    const trimmed = editingTitle.trim();
    if (!trimmed) {
      setError("Todo title cannot be empty.");
      return;
    }

    setError(null);
    setItemPending(todoId, true);

    try {
      const response = await fetch(`/api/todos/${todoId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: trimmed }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        todo?: TodoItem;
        error?: string;
      };

      if (!response.ok || !data.todo) {
        setError(data.error ?? "Unable to update todo.");
        return;
      }

      setTodos((prev) =>
        prev.map((item) => (item.id === todoId ? data.todo! : item))
      );
      setEditingId(null);
      setEditingTitle("");
    } catch {
      setError("Network error while updating todo.");
    } finally {
      setItemPending(todoId, false);
    }
  }

  async function handleDelete(todoId: number) {
    setError(null);
    setItemPending(todoId, true);

    try {
      const response = await fetch(`/api/todos/${todoId}`, {
        method: "DELETE",
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!response.ok) {
        setError(data.error ?? "Unable to delete todo.");
        return;
      }

      setTodos((prev) => prev.filter((item) => item.id !== todoId));
      if (editingId === todoId) {
        cancelEditing();
      }
    } catch {
      setError("Network error while deleting todo.");
    } finally {
      setItemPending(todoId, false);
    }
  }

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            My Todos
          </h2>
          <p className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400">
            {activeCount} active, {completedCount} completed
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-50 p-1 text-xs font-medium dark:border-zinc-800 dark:bg-zinc-900">
          {(["all", "active", "completed"] as const).map((tab) => {
            const isActive = filter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-md px-3 py-1.5 capitalize transition ${
                  isActive
                    ? "bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-50"
                    : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleCreate} className="mt-5 flex gap-2.5">
        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="Add a new task..."
          maxLength={200}
          disabled={isCreating}
          aria-label="New todo title"
          className="h-10 flex-1 rounded-lg border border-zinc-300 bg-white px-3.5 text-sm text-zinc-900 outline-none transition focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-zinc-300 dark:focus:ring-zinc-300/15"
        />
        <button
          type="submit"
          disabled={isCreating}
          className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          {isCreating ? "Adding..." : "Add todo"}
        </button>
      </form>

      {visibleTodos.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-zinc-200 py-10 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
          {todos.length === 0
            ? "No todos yet. Add your first task above."
            : `No ${filter} todos.`}
        </div>
      ) : (
        <ul className="mt-5 divide-y divide-zinc-200 rounded-xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
          {visibleTodos.map((todo) => {
            const isPending = pendingIds.includes(todo.id);
            const isEditing = editingId === todo.id;

            return (
              <li
                key={todo.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <input
                    type="checkbox"
                    checked={todo.completed}
                    disabled={isPending || isEditing}
                    onChange={() => handleToggle(todo)}
                    aria-label={`Mark "${todo.title}" as ${
                      todo.completed ? "incomplete" : "complete"
                    }`}
                    className="h-4 w-4 shrink-0 cursor-pointer rounded border-zinc-300 accent-zinc-900 dark:border-zinc-700 dark:accent-zinc-100"
                  />

                  {isEditing ? (
                    <input
                      type="text"
                      value={editingTitle}
                      onChange={(e) => setEditingTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          void handleSaveEdit(todo.id);
                        } else if (e.key === "Escape") {
                          cancelEditing();
                        }
                      }}
                      maxLength={200}
                      disabled={isPending}
                      autoFocus
                      className="h-8 flex-1 rounded-md border border-zinc-300 bg-white px-2.5 text-sm text-zinc-900 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                    />
                  ) : (
                    <span
                      className={`truncate text-sm ${
                        todo.completed
                          ? "text-zinc-400 line-through dark:text-zinc-500"
                          : "text-zinc-900 dark:text-zinc-100"
                      }`}
                    >
                      {todo.title}
                    </span>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {isEditing ? (
                    <>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleSaveEdit(todo.id)}
                        className="rounded-md bg-zinc-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={cancelEditing}
                        className="rounded-md px-2.5 py-1 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => startEditing(todo)}
                        className="rounded-md px-2.5 py-1 text-xs font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-50 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleDelete(todo.id)}
                        className="rounded-md px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-950/40"
                      >
                        Delete
                      </button>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

