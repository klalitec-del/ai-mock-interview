import Link from "next/link";
import { auth } from "@clerk/nextjs/server";

export default async function Home() {
  const { userId } = await auth();
  const primary = userId ? "/dashboard" : "/sign-up";

  return (
    <main className="min-h-screen flex flex-col">
      <header className="flex items-center justify-between px-8 py-4 bg-white border-b">
        <span className="font-bold text-xl text-blue-600">AI Mock Interview</span>
        <nav className="flex gap-3">
          {userId ? (
            <Link href="/dashboard" className="px-4 py-2 rounded-lg bg-blue-600 text-white">
              Go to Dashboard
            </Link>
          ) : (
            <>
              <Link href="/sign-in" className="px-4 py-2 rounded-lg border">Sign In</Link>
              <Link href="/sign-up" className="px-4 py-2 rounded-lg bg-blue-600 text-white">
                Get Started
              </Link>
            </>
          )}
        </nav>
      </header>
      <section className="flex-1 flex flex-col items-center justify-center text-center px-6 gap-6">
        <h1 className="text-4xl md:text-5xl font-bold max-w-3xl">
          Practise interviews with an AI interviewer before the real one
        </h1>
        <p className="text-gray-600 max-w-xl">
          Choose a role, answer questions out loud, and get clear feedback on every answer.
        </p>
        <Link href={primary} className="px-6 py-3 rounded-lg bg-blue-600 text-white text-lg">
          {userId ? "Go to Dashboard" : "Start Practising Free"}
        </Link>
      </section>
    </main>
  );
}
