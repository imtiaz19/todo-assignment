import Link from "next/link";
import { Suspense } from "react";
import { SignOutButton } from "@/components/SignOutButton";
import { getSession } from "@/lib/auth";

async function HomeContent() {
  const session = await getSession();

  return (
    <>
      <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
        {session
          ? `You are signed in as ${session.name} (${session.email}).`
          : "Create an account or sign in with your email and password stored securely in MySQL."}
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {session ? (
          <>
            <Link
              href="/dashboard"
              className="inline-flex h-10 items-center justify-center rounded-lg bg-zinc-900 px-5 text-sm font-medium text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              Go to Dashboard
            </Link>
            <SignOutButton />
          </>
        ) : (
          <>
            <Link
              href="/signin"
              className="inline-flex h-10 items-center justify-center rounded-lg bg-zinc-900 px-5 text-sm font-medium text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="inline-flex h-10 items-center justify-center rounded-lg border border-zinc-300 bg-white px-5 text-sm font-medium text-zinc-800 transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
            >
              Create account
            </Link>
          </>
        )}
      </div>
    </>
  );
}

export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center bg-zinc-50 px-4 py-12 dark:bg-black">
      <div className="w-full max-w-lg rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
        <span className="inline-flex items-center rounded-full bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
          Next.js + MySQL Auth
        </span>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          Todo App Authentication
        </h1>
        <Suspense
          fallback={
            <div className="mt-4 h-20 animate-pulse rounded-lg bg-zinc-100 dark:bg-zinc-900" />
          }
        >
          <HomeContent />
        </Suspense>
      </div>
    </main>
  );
}
