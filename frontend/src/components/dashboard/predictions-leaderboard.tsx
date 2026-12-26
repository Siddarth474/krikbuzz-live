import { Trophy } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { LeaderboardEntry } from "@/services/predictions.service";
import { getTeamInitials } from "./types";

interface PredictionsLeaderboardProps {
  entries: LeaderboardEntry[];
}

function getRankBadgeClass(rank: number): string {
  if (rank === 1) return "bg-primary text-primary-foreground";
  if (rank === 2) return "bg-accent text-accent-foreground ring-1 ring-primary/30";
  if (rank === 3) return "bg-secondary text-secondary-foreground";
  return "bg-transparent text-muted-foreground";
}

export function PredictionsLeaderboard({
  entries,
}: PredictionsLeaderboardProps) {
  return (
    <Card className="h-fit border-border/80 bg-card shadow-sm [--card-spacing:--spacing(5)]">
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
        <CardTitle className="flex items-center gap-2 text-base font-semibold tracking-tight">
          <Trophy className="size-4 text-primary" aria-hidden="true" />
          Prediction Leaderboard
        </CardTitle>
        <span className="text-xs font-medium text-muted-foreground">
          Top 10
        </span>
      </CardHeader>

      <CardContent>
        <div className="grid grid-cols-[2rem_1fr_auto] items-center border-b border-border pb-2 text-xs font-medium text-muted-foreground">
          <span>#</span>
          <span>User</span>
          <span>Points</span>
        </div>

        {entries.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-3 py-12 text-center">
            <span className="mb-3 flex size-10 items-center justify-center rounded-full bg-surface text-muted-foreground">
              <Trophy className="size-5" aria-hidden="true" />
            </span>
            <p className="text-sm font-medium text-foreground">
              No rankings yet
            </p>
            <p className="mt-1 max-w-[16rem] text-xs text-muted-foreground">
              Over predictions and live standings will appear here soon.
            </p>
          </div>
        ) : (
          <ul
            aria-label="Prediction leaderboard rankings"
            className="divide-y divide-border/70"
          >
            {entries.map((entry) => (
              <li
                key={entry.userId}
                className="grid grid-cols-[2rem_1fr_auto] items-center gap-2 py-3"
              >
                <span
                  className={`flex size-6 items-center justify-center rounded-full text-xs font-bold tabular-nums ${getRankBadgeClass(entry.rank)}`}
                >
                  {entry.rank}
                </span>

                <div className="flex min-w-0 items-center gap-2.5">
                  {/* <span
                    aria-hidden="true"
                    className="flex size-7 shrink-0 items-center justify-center rounded-full bg-surface text-[11px] font-semibold text-foreground ring-1 ring-border"
                  >
                    {getTeamInitials(entry.name)}
                  </span> */}
                  <span className="truncate text-sm font-medium text-foreground">
                    {entry.name}
                  </span>
                </div>

                <span className="text-sm font-bold text-foreground tabular-nums">
                  {entry.points}
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
