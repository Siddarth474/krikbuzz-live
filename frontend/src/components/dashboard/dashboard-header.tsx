"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogIn, LogOut, Radio, User, UserPlus } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { authService, type AuthUser } from "@/services/auth.service";

interface DashboardHeaderProps {
  isConnected?: boolean;
}

function getFirstInitial(name: string): string {
  const trimmed = name.trim();
  return trimmed ? trimmed[0].toUpperCase() : "U";
}

export function DashboardHeader({ isConnected = true }: DashboardHeaderProps) {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    let cancelled = false;

    authService.me().then((verifiedUser) => {
      if (!cancelled) {
        setUser(verifiedUser);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSignOut() {
    await authService.logout();
    setUser(null);
    router.push("/login");
    router.refresh();
  }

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

          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label={user ? `${user.name} account menu` : "Account menu"}
              className={
                user
                  ? "flex size-9 cursor-pointer items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground shadow-xs transition-opacity outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring"
                  : "flex size-9 cursor-pointer items-center justify-center rounded-full border border-border bg-background text-foreground shadow-xs transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
              }
            >
              {user ? (
                getFirstInitial(user.name)
              ) : (
                <User className="size-4" aria-hidden="true" />
              )}
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-52">
              {user ? (
                <>
                  <DropdownMenuGroup>
                    <DropdownMenuLabel className="flex flex-col gap-0.5 py-1.5">
                      <span className="truncate text-sm font-semibold text-foreground">
                        {user.name}
                      </span>
                      <span className="truncate text-xs font-normal text-muted-foreground">
                        {user.email}
                      </span>
                    </DropdownMenuLabel>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={handleSignOut}
                    className="cursor-pointer"
                  >
                    <LogOut aria-hidden="true" />
                    Sign out
                  </DropdownMenuItem>
                </>
              ) : (
                <>
                  <DropdownMenuGroup>
                    <DropdownMenuLabel className="py-1.5">
                      Account
                    </DropdownMenuLabel>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => router.push("/login")}
                    className="cursor-pointer"
                  >
                    <LogIn aria-hidden="true" />
                    Log in
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => router.push("/signup")}
                    className="cursor-pointer"
                  >
                    <UserPlus aria-hidden="true" />
                    Create account
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
