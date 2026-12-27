import { Radio, Sparkles } from "lucide-react";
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

function getRowHighlightClass(ball: BallEvent): string {
  if (ball.isWicket) {
    return "border-l-[3px] border-l-live bg-live/[0.06]";
  }
  if (ball.batterRuns === 6) {
    return "border-l-[3px] border-l-primary bg-primary/[0.07]";
  }
  if (ball.batterRuns === 4) {
    return "border-l-[3px] border-l-primary/60 bg-accent/45";
  }
  if (!ball.isLegal) {
    return "border-l-[3px] border-l-muted-foreground/40 bg-muted/40";
  }
  return "border-l-[3px] border-l-transparent";
}

function getTimelineDotClass(ball: BallEvent, isLatest: boolean): string {
  if (ball.isWicket) return "size-2 shrink-0 rounded-full bg-live";
  if (ball.batterRuns === 6 || isLatest) {
    return "size-2 shrink-0 rounded-full bg-primary";
  }
  if (ball.batterRuns === 4) return "size-2 shrink-0 rounded-full bg-primary/70";
  return "size-2 shrink-0 rounded-full bg-muted-foreground/35";
}

export function BallByBallFeed({ balls }: BallByBallFeedProps) {
  return (
    <Card className="border-border/80 bg-card shadow-sm [--card-spacing:--spacing(3.5)] sm:[--card-spacing:--spacing(5)]">
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-1">
        <CardTitle className="flex items-center gap-2 text-base font-semibold tracking-tight">
          <Radio className="size-4 text-primary" aria-hidden="true" />
          Ball-by-Ball
        </CardTitle>
        {balls.length > 0 && (
          <span className="rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
            {balls.length} {balls.length === 1 ? "ball" : "balls"}
          </span>
        )}
      </CardHeader>

      <CardContent className="flex flex-col gap-3.5 sm:gap-4">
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
            className="relative flex max-h-[60dvh] flex-col divide-y divide-border/70 overflow-y-auto overscroll-contain rounded-xl border border-border/70 bg-surface/60 sm:max-h-[480px]"
          >
            {balls.map((ball, index) => {
              const isLatest = index === 0;
              const overLabel = `${ball.overNumber}.${ball.ballNumber}`;
              const isBigMoment =
                ball.isWicket || ball.batterRuns === 6 || ball.batterRuns === 4;
              const commentary = ball.commentary;

              return (
                <li
                  key={`${ball.matchId}-${ball.seq}`}
                  className={`relative flex flex-col gap-2.5 px-3 py-3.5 transition-colors duration-300 sm:px-4 ${getRowHighlightClass(ball)}`}
                >
                  {/* Ball header & summary */}
                  <div className="flex items-start gap-2.5 sm:items-center sm:gap-3.5">
                    <div className="flex shrink-0 items-center gap-2 pt-0.5 sm:gap-2.5 sm:pt-0">
                      <span
                        aria-hidden="true"
                        className={getTimelineDotClass(ball, isLatest)}
                      />

                      <span className="w-7 text-xs font-semibold text-foreground tabular-nums sm:w-9 sm:text-sm">
                        {overLabel}
                      </span>

                      <span
                        className={`flex size-8 items-center justify-center rounded-full text-xs font-bold tabular-nums sm:size-9 ${
                          isBigMoment ? "shadow-xs ring-2 ring-background" : ""
                        } ${getBallToneClass(ball)}`}
                      >
                        {getBallLabel(ball)}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p
                          className={`text-[13px] leading-snug text-foreground sm:truncate sm:text-sm ${
                            isBigMoment ? "font-semibold" : "font-medium"
                          }`}
                        >
                          {getBallDescription(ball)}
                        </p>

                        <span
                          className={
                            isLatest
                              ? "shrink-0 pt-0.5 text-[11px] font-semibold text-primary sm:text-xs"
                              : "shrink-0 pt-0.5 text-[11px] text-muted-foreground tabular-nums sm:text-xs"
                          }
                        >
                          {isLatest
                            ? "Just now"
                            : formatBallTime(ball.createdAt)}
                        </span>
                      </div>

                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {ball.bowlerName} to {ball.batterName}
                      </p>
                    </div>
                  </div>

                  {/* Inline AI Commentary — full width on mobile for readability */}
                  <div className="ml-0 sm:ml-[4.5rem]">
                    {commentary?.status === "GENERATED" &&
                    commentary.content ? (
                      <div
                        key={commentary.generatedAt ?? commentary.content}
                        className="animate-in fade-in slide-in-from-bottom-1 duration-500 flex flex-col gap-1 rounded-lg border border-border/60 bg-card/90 px-3 py-2"
                      >
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold tracking-wider text-primary uppercase">
                          <Sparkles className="size-3" aria-hidden="true" />
                          AI Commentary
                        </span>
                        <p className="text-xs leading-relaxed text-foreground/90 sm:text-[13px]">
                          {commentary.content}
                        </p>
                      </div>
                    ) : commentary?.status === "FAILED" ? (
                      <p className="inline-flex items-center gap-1.5 rounded-lg bg-muted/50 px-2.5 py-1.5 text-[11px] text-muted-foreground">
                        <Sparkles
                          className="size-3 shrink-0 opacity-60"
                          aria-hidden="true"
                        />
                        Commentary unavailable for this delivery.
                      </p>
                    ) : (
                      <p className="inline-flex items-center gap-1.5 px-1 text-[11px] text-muted-foreground">
                        <Sparkles
                          className="size-3 shrink-0 animate-pulse text-primary/70"
                          aria-hidden="true"
                        />
                        <span>AI commentary coming up...</span>
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {/* Legend */}
        <div
          aria-label="Ball outcome legend"
          className="flex flex-wrap items-center justify-center gap-x-3.5 gap-y-2 border-t border-border/60 pt-3 text-[11px] text-muted-foreground sm:gap-x-4 sm:text-xs"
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
