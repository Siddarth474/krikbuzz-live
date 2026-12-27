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
    <Card className="border-border/80 bg-card shadow-sm [--card-spacing:--spacing(4)] sm:[--card-spacing:--spacing(6)]">
      <CardContent className="flex flex-col gap-4 sm:gap-5">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-[11px] font-medium text-muted-foreground sm:text-sm">
            T20 &bull; Demo Match &bull; Cycle {match.currentCycle}
          </p>

          <span
            className={
              isLive
                ? "inline-flex shrink-0 items-center gap-1.5 rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-accent-foreground sm:px-2.5 sm:py-1 sm:text-xs"
                : "inline-flex shrink-0 items-center gap-1.5 rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground sm:px-2.5 sm:py-1 sm:text-xs"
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
          <div className="flex flex-col items-center gap-1.5 text-center sm:flex-row sm:gap-4 sm:text-left">
            <div
              aria-hidden="true"
              className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-xs font-bold tracking-wide text-primary-foreground shadow-xs sm:size-13 sm:text-base"
            >
              {teamAInitials}
            </div>

            <div className="min-w-0">
              <p className="text-xs font-bold tracking-tight text-foreground sm:text-lg">
                {teamACode}
              </p>
              <p className="hidden truncate text-xs text-muted-foreground sm:block">
                {match.teamA}
              </p>
            </div>
          </div>

          {/* Center Score & Rate */}
          <div className="flex flex-col items-center px-1 text-center">
            <p className="text-xl font-extrabold tracking-tight text-foreground tabular-nums sm:text-4xl">
              {match.totalRuns}/{match.wickets}
            </p>
            <div className="mt-1 flex items-center gap-1.5 whitespace-nowrap text-[11px] font-medium text-muted-foreground tabular-nums sm:gap-2 sm:text-sm">
              <span>{match.overs} Ov</span>
              <span aria-hidden="true">&bull;</span>
              <span>RR {match.runRate.toFixed(2)}</span>
            </div>
          </div>

          {/* Bowling / Waiting Team */}
          <div className="flex flex-col-reverse items-center gap-1.5 text-center sm:flex-row sm:justify-end sm:gap-4 sm:text-right">
            <div className="min-w-0">
              <p className="text-xs font-bold tracking-tight text-foreground sm:text-lg">
                {teamBCode}
              </p>
              <p className="hidden truncate text-xs font-medium text-muted-foreground sm:block">
                &mdash;
              </p>
            </div>

            <div
              aria-hidden="true"
              className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-border bg-secondary text-xs font-bold tracking-wide text-secondary-foreground sm:size-13 sm:text-base"
            >
              {teamBInitials}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
