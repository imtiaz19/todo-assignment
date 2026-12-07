import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";
import { getSession } from "@/lib/auth";

async function SignupContent() {
  const session = await getSession();
  if (session) {
    redirect("/dashboard");
  }

  return <AuthForm mode="signup" />;
}

export default function SignupPage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-zinc-50 px-4 py-12 dark:bg-black">
      <Suspense
        fallback={
          <div className="h-[440px] w-full max-w-md animate-pulse rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950" />
        }
      >
        <SignupContent />
      </Suspense>
    </main>
  );
}
