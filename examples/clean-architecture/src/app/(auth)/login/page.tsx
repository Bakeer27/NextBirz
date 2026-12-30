import { signIn } from "@/infrastructure/auth/auth";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-50 px-4 py-12 dark:bg-zinc-950">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <a href="/" className="text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200">
          &larr; Back to home
        </a>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">
          Sign in to clean-architecture-example
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Authenticate with your OAuth provider via Auth.js.
        </p>
        <form
          className="mt-6"
          action={async () => {
            "use server";
            await signIn("github", { redirectTo: "/dashboard" });
          }}
        >
          <button
            type="submit"
            className="w-full rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
          >
            Continue with GitHub
          </button>
        </form>
      </div>
    </main>
  );
}
