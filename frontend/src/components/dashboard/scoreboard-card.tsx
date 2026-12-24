import { Card, CardContent } from "@/components/ui/card";
import {
  getTeamCode,
  getTeamInitials,
  type MatchSummary,
} from "./types";

interface ScoreboardCardProps {
  match: MatchSummary;
}

export function ScoreboardCard({ match }: ScoreboardCardProps) {
  const isLive = match.status === "LIVE";
  const teamACode = getTeamCode(match.teamA);
  const teamBCode = getTeamCode(match.teamB);
  const teamAInitials = getTeamInitials(match.teamA);
  const teamBInitials = getTeamInitials(match.teamB);

  return (
    <Card className="border-border/80 bg-card shadow-sm [--card-spacing:--spacing(5)] sm:[--card-spacing:--spacing(6)]">
      <CardContent className="flex flex-col gap-5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-muted-foreground sm:text-sm">
            T20 &bull; Demo Match &bull; Cycle {match.currentCycle}
          </p>

          <span
            className={
              isLive
                ? "inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground"
                : "inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground"
            }
          >
            <span
              aria-hidden="true"
              className={
                isLive
                  ? "size-1.5 animate-pulse rounded-full bg-primary"
                  : "size-1.5 rounded-full bg-muted-foreground"
              }
            />
            {match.status}
          </span>
        </div>

        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-6">
          {/* Batting Team */}
          <div className="flex items-center gap-3 sm:gap-4">
            <div
              aria-hidden="true"
              className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-sm font-bold tracking-wide text-primary-foreground shadow-xs sm:size-13 sm:text-base"
            >
              {teamAInitials}
            </div>

            <div className="min-w-0">
              <p className="text-sm font-bold tracking-tight text-foreground sm:text-lg">
                {teamACode}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {match.teamA}
              </p>
            </div>
          </div>

          {/* Center Score & Divider */}
          <div className="flex flex-col items-center text-center">
            <p className="text-2xl font-extrabold tracking-tight text-foreground tabular-nums sm:text-4xl">
              {match.totalRuns}/{match.wickets}
            </p>
            <p className="mt-1 text-xs font-medium text-muted-foreground tabular-nums sm:text-sm">
              {match.overs} Overs &bull; RR {match.runRate.toFixed(2)}
            </p>
          </div>

          {/* Bowling / Waiting Team */}
          <div className="flex items-center justify-end gap-3 text-right sm:gap-4">
            <div className="min-w-0">
              <p className="text-sm font-bold tracking-tight text-foreground sm:text-lg">
                {teamBCode}
              </p>
              <p className="truncate text-xs font-medium text-muted-foreground">
                &mdash;
              </p>
            </div>

            <div
              aria-hidden="true"
              className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-border bg-secondary text-sm font-bold tracking-wide text-secondary-foreground sm:size-13 sm:text-base"
            >
              {teamBInitials}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
