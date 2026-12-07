"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

interface SignOutButtonProps {
  label?: string;
  redirectTo?: string;
  className?: string;
}

export function SignOutButton({
  label = "Sign Out",
  redirectTo = "/signin",
  className = "inline-flex items-center justify-center rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-900 transition hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800",
}: SignOutButtonProps) {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);

  async function handleSignOut() {
    setIsPending(true);
    try {
      await fetch("/api/auth/signout", { method: "POST" });
      router.push(redirectTo);
      router.refresh();
    } finally {
      setIsPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={isPending}
      className={className}
    >
      {isPending ? "Signing out..." : label}
    </button>
  );
}
