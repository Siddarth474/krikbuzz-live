import type { Metadata } from "next";
import Link from "next/link";
import { Radio } from "lucide-react";

export const metadata: Metadata = {
  title: "Krikbuzz Live — Sign In",
  description: "Follow live cricket action, predictions, chat, and AI insights.",
};

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-dvh flex-col bg-background">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-10%,color-mix(in_oklch,var(--primary)_14%,transparent),transparent)]"
      />

      <header className="relative z-10 flex items-center justify-between px-4 py-5 sm:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 text-foreground transition-opacity hover:opacity-80"
        >
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
            <Radio className="size-4" aria-hidden="true" />
          </span>
          <span className="text-base font-semibold tracking-tight">
            Krikbuzz <span className="text-primary">Live</span>
          </span>
        </Link>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-xs font-medium text-muted-foreground shadow-xs">
          <span
            aria-hidden="true"
            className="size-1.5 animate-pulse rounded-full bg-live"
          />
          Live Match Center
        </span>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-6 sm:px-6">
        <div className="w-full max-w-md">{children}</div>
      </main>

      <footer className="relative z-10 px-4 py-4 text-center text-xs text-muted-foreground">
        Ball-by-ball updates, over predictions, fan chat &amp; AI commentary.
      </footer>
    </div>
  );
}
