import Link from "next/link";
import { Radio, User } from "lucide-react";
import { Button } from "@/components/ui/button";

interface DashboardHeaderProps {
  isConnected?: boolean;
}

export function DashboardHeader({ isConnected = true }: DashboardHeaderProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-border/80 bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2.5 text-foreground transition-opacity hover:opacity-85"
        >
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
            <Radio className="size-4" aria-hidden="true" />
          </span>
          <span className="text-lg font-bold tracking-tight">
            Krikbuzz <span className="text-primary">Live</span>
          </span>
        </Link>

        <div className="flex items-center gap-3">
          <div
            role="status"
            aria-live="polite"
            className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground shadow-xs"
          >
            <span
              aria-hidden="true"
              className={
                isConnected
                  ? "size-2 animate-pulse rounded-full bg-primary"
                  : "size-2 rounded-full bg-muted-foreground/50"
              }
            />
            <span className={isConnected ? "text-foreground" : ""}>
              {isConnected ? "Live" : "Reconnecting"}
            </span>
          </div>

          <Link href="/login" aria-label="Account sign in">
            <Button
              variant="outline"
              size="icon"
              className="rounded-full"
              tabIndex={-1}
            >
              <User className="size-4" aria-hidden="true" />
            </Button>
          </Link>
        </div>
      </div>
    </header>
  );
}
