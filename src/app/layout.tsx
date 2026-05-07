import "./globals.css";
import type { Metadata } from "next";
import Link from "next/link";
import { auth, signOut } from "@/lib/auth";

export const metadata: Metadata = {
  title: "P2W OS — Playing-to-Win Strategy Coach",
  description: "Build a real Playing-to-Win strategy: cascade, hypotheses, and tests in one place.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  return (
    <html lang="en">
      <body>
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
            <Link href="/" className="flex items-center gap-2 font-semibold">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-ink text-white">P2W</span>
              <span>Playing-to-Win OS</span>
            </Link>
            <nav className="flex items-center gap-3 text-sm">
              {session?.user ? (
                <>
                  <Link href="/strategies" className="btn-ghost">Strategies</Link>
                  <Link href="/workspaces" className="btn-ghost">Workspaces</Link>
                  <span className="text-slate-500">{session.user.email}</span>
                  <form action={async () => { "use server"; await signOut({ redirectTo: "/" }); }}>
                    <button className="btn-ghost">Sign out</button>
                  </form>
                </>
              ) : (
                <>
                  <Link href="/signin" className="btn-ghost">Sign in</Link>
                  <Link href="/signup" className="btn-primary">Get started</Link>
                </>
              )}
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
        <footer className="mx-auto max-w-6xl px-4 py-8 text-xs text-slate-400">
          Built on Lafley & Martin's <em>Playing to Win</em>. This tool helps you make choices — it cannot make them for you.
        </footer>
      </body>
    </html>
  );
}
