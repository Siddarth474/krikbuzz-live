import { Radio } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  formatBallTime,
  getBallDescription,
  getBallLabel,
  getBallToneClass,
  type BallEvent,
} from "./types";

interface BallByBallFeedProps {
  balls: BallEvent[];
}

const LEGEND_ITEMS = [
  { label: "0", name: "Dot", className: "bg-muted text-muted-foreground" },
  { label: "1", name: "Single", className: "bg-secondary text-foreground" },
  {
    label: "4",
    name: "Four",
    className: "bg-accent text-accent-foreground ring-1 ring-primary/30",
  },
  { label: "6", name: "Six", className: "bg-primary text-primary-foreground" },
  { label: "W", name: "Wicket", className: "bg-live text-live-foreground" },
];

export function BallByBallFeed({ balls }: BallByBallFeedProps) {
  return (
    <Card className="border-border/80 bg-card shadow-sm [--card-spacing:--spacing(4)] sm:[--card-spacing:--spacing(5)]">
      <CardHeader className="pb-1">
        <CardTitle className="flex items-center gap-2 text-base font-semibold tracking-tight">
          <Radio className="size-4 text-primary" aria-hidden="true" />
          Ball-by-Ball
        </CardTitle>
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        {balls.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-surface px-4 py-10 text-center">
            <p className="text-sm font-medium text-foreground">
              Waiting for the next delivery
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Live ball-by-ball updates will appear here automatically.
            </p>
          </div>
        ) : (
          <ul
            aria-label="Ball by ball updates"
            className="relative flex max-h-[420px] flex-col divide-y divide-border/70 overflow-y-auto overscroll-contain rounded-xl border border-border/70 bg-surface/60"
          >
            {balls.map((ball, index) => {
              const isLatest = index === 0;
              const overLabel = `${ball.overNumber}.${ball.ballNumber}`;

              return (
                <li
                  key={`${ball.matchId}-${ball.seq}`}
                  className="relative flex items-center gap-3 px-3 py-3 sm:gap-4 sm:px-4"
                >
                  {/* Timeline dot */}
                  <span
                    aria-hidden="true"
                    className={
                      isLatest
                        ? "size-2 shrink-0 rounded-full bg-primary"
                        : ball.batterRuns === 4 || ball.batterRuns === 6
                          ? "size-2 shrink-0 rounded-full bg-primary/70"
                          : "size-2 shrink-0 rounded-full bg-muted-foreground/35"
                    }
                  />

                  <span className="w-8 shrink-0 text-xs font-semibold text-foreground tabular-nums sm:w-9 sm:text-sm">
                    {overLabel}
                  </span>

                  <span
                    className={`flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums ${getBallToneClass(ball)}`}
                  >
                    {getBallLabel(ball)}
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">
                      {getBallDescription(ball)}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {ball.bowlerName} to {ball.batterName}
                    </p>
                  </div>

                  <span
                    className={
                      isLatest
                        ? "shrink-0 text-xs font-medium text-primary"
                        : "shrink-0 text-xs text-muted-foreground tabular-nums"
                    }
                  >
                    {isLatest ? "Just now" : formatBallTime(ball.createdAt)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}

        {/* Legend */}
        <div
          aria-label="Ball outcome legend"
          className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 pt-1 text-xs text-muted-foreground"
        >
          {LEGEND_ITEMS.map((item) => (
            <div key={item.name} className="inline-flex items-center gap-1.5">
              <span
                className={`flex size-5 items-center justify-center rounded-full text-[10px] font-bold ${item.className}`}
              >
                {item.label}
              </span>
              <span>{item.name}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
