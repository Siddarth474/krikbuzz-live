"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { CheckCircle2, Clock, Lock, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getApiErrorMessage } from "@/services/auth.service";
import {
  predictionsService,
  type BucketInput,
  type PredictionOpenPayload,
  type PredictionScoredPayload,
} from "@/services/predictions.service";

interface PredictionsPanelProps {
  matchId: string | null;
  predictionWindow: PredictionOpenPayload | null;
  lastScored: PredictionScoredPayload | null;
}

const BUCKET_OPTIONS: Array<{
  value: BucketInput;
  label: string;
  hint: string;
}> = [
  { value: "0-5", label: "0–5 runs", hint: "Tight over" },
  { value: "6-10", label: "6–10 runs", hint: "Steady over" },
  { value: "11+", label: "11+ runs", hint: "Big over" },
];

export function PredictionsPanel({
  matchId,
  predictionWindow,
  lastScored,
}: PredictionsPanelProps) {
  const router = useRouter();
  const [now, setNow] = useState(() => Date.now());
  const [selectedBucket, setSelectedBucket] = useState<BucketInput | null>(
    null,
  );
  const [submittedBucket, setSubmittedBucket] = useState<BucketInput | null>(
    null,
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!predictionWindow) return;

    const interval = setInterval(() => {
      setNow(Date.now());
    }, 250);

    return () => clearInterval(interval);
  }, [predictionWindow]);

  const secondsLeft = predictionWindow
    ? Math.max(
        0,
        Math.ceil((new Date(predictionWindow.locksAt).getTime() - now) / 1000),
      )
    : 0;
  const isWindowActive = Boolean(predictionWindow && secondsLeft > 0);
  const hasSubmitted = submittedBucket !== null;

  async function handleSubmit() {
    if (!matchId || !predictionWindow || !selectedBucket || !isWindowActive) {
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      await predictionsService.submitPrediction(matchId, {
        innings: predictionWindow.innings,
        over: predictionWindow.overNumber,
        bucket: selectedBucket,
      });
      setSubmittedBucket(selectedBucket);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        router.push("/login");
        return;
      }
      setError(getApiErrorMessage(err, "Could not submit your prediction."));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card className="border-border/80 bg-card shadow-sm [--card-spacing:--spacing(4)] sm:[--card-spacing:--spacing(5)]">
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-1">
        <CardTitle className="flex items-center gap-2 text-base font-semibold tracking-tight">
          <Trophy className="size-4 text-primary" aria-hidden="true" />
          Over Predictions
        </CardTitle>

        {isWindowActive ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground tabular-nums">
            <Clock className="size-3.5" aria-hidden="true" />
            {secondsLeft}s left
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
            <Lock className="size-3" aria-hidden="true" />
            Locked
          </span>
        )}
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        {lastScored && (
          <div className="rounded-xl border border-primary/20 bg-accent/60 px-4 py-3 text-sm">
            <p className="font-semibold text-foreground">
              Over {lastScored.overNumber + 1} result:{" "}
              <span className="text-primary tabular-nums">
                {lastScored.actualRuns} runs
              </span>{" "}
              ({lastScored.actualBucket})
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {lastScored.scoredCount > 0
                ? `Scored ${lastScored.scoredCount} prediction${lastScored.scoredCount === 1 ? "" : "s"}. Leaderboard updated!`
                : "No predictions were placed for this over."}
            </p>
          </div>
        )}

        {isWindowActive && predictionWindow ? (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-muted-foreground">
              Predict total runs in{" "}
              <span className="font-semibold text-foreground">
                Over {predictionWindow.overNumber + 1}
              </span>
              . Exact match = <strong>10 pts</strong>, adjacent ={" "}
              <strong>3 pts</strong>.
            </p>

            {hasSubmitted ? (
              <div className="flex items-center gap-2 rounded-xl border border-primary/30 bg-accent px-4 py-4 text-sm font-medium text-accent-foreground">
                <CheckCircle2
                  className="size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span>
                  Locked in <strong>{submittedBucket}</strong> runs for Over{" "}
                  {predictionWindow.overNumber + 1}. Good luck!
                </span>
              </div>
            ) : (
              <>
                {error && (
                  <p
                    role="alert"
                    className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
                  >
                    {error}
                  </p>
                )}

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {BUCKET_OPTIONS.map((option) => {
                    const isSelected = selectedBucket === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => setSelectedBucket(option.value)}
                        aria-pressed={isSelected}
                        className={
                          isSelected
                            ? "flex flex-col items-center justify-center rounded-xl border-2 border-primary bg-accent px-4 py-3.5 text-center transition-all"
                            : "flex flex-col items-center justify-center rounded-xl border border-border bg-surface/60 px-4 py-3.5 text-center transition-all hover:border-primary/40 hover:bg-accent/40"
                        }
                      >
                        <span className="text-sm font-bold text-foreground">
                          {option.label}
                        </span>
                        <span className="mt-0.5 text-xs text-muted-foreground">
                          {option.hint}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <Button
                  type="button"
                  size="lg"
                  disabled={!selectedBucket || isSubmitting}
                  onClick={handleSubmit}
                  className="h-10 w-full sm:w-auto sm:self-end"
                >
                  {isSubmitting ? "Submitting..." : "Lock Prediction"}
                </Button>
              </>
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-surface px-4 py-10 text-center">
            <p className="text-sm font-medium text-foreground">
              Waiting for the next over
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              A 15-second prediction window opens right after each over
              finishes.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
