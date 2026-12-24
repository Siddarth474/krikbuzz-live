import { Trophy } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function PredictionsLeaderboard() {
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
      </CardContent>
    </Card>
  );
}
