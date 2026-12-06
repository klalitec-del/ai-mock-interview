import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { UserButton } from "@clerk/nextjs";

export default async function RootGroupLayout({ children }: { children: React.ReactNode }) {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between px-8 py-4 bg-white border-b">
        <Link href="/dashboard" className="font-bold text-xl text-blue-600">
          AI Mock Interview
        </Link>
        <UserButton />
      </header>
      <div className="max-w-5xl mx-auto p-6">{children}</div>
    </div>
  );
}
