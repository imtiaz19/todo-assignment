import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignOutButton } from "@/components/SignOutButton";
import { TodoList } from "@/components/TodoList";
import { getCurrentUser } from "@/lib/auth";
import { listTodosByUser } from "@/models/Todo";

async function DashboardContent() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/signin");
  }

  const todos = await listTodosByUser(Number(user.id));

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Signed in
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            Hello, {user.name}
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            {user.email}
          </p>
        </div>
        <SignOutButton />
      </header>

      <TodoList initialTodos={todos} />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <main className="flex flex-1 flex-col bg-zinc-50 px-4 py-10 dark:bg-black">
      <Suspense
        fallback={
          <div className="mx-auto h-80 w-full max-w-3xl animate-pulse rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950" />
        }
      >
        <DashboardContent />
      </Suspense>
    </main>
  );
}
