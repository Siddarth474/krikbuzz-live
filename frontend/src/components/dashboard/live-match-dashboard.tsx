"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { DashboardHeader } from "./dashboard-header";
import { DashboardTabs } from "./dashboard-tabs";
import { PredictionsLeaderboard } from "./predictions-leaderboard";
import { ScoreboardCard } from "./scoreboard-card";
import {
  applyBallToMatch,
  type BallCommentaryPayload,
  type BallEvent,
  type MatchSummary,
} from "./types";
import { useMatchSocket } from "@/hooks/use-match-socket";
import { chatService, type ChatMessage } from "@/services/chat.service";
import { matchesService } from "@/services/matches.service";
import {
  predictionsService,
  type LeaderboardEntry,
  type PredictionOpenPayload,
  type PredictionScoredPayload,
} from "@/services/predictions.service";
import { getApiErrorMessage } from "@/services/auth.service";

const DEMO_MATCH_ID = "demo";
const MAX_FEED_BALLS = 30;
const MAX_CHAT_MESSAGES = 30;

export function LiveMatchDashboard() {
  const [match, setMatch] = useState<MatchSummary | null>(null);
  const [balls, setBalls] = useState<BallEvent[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [hasUnreadChat, setHasUnreadChat] = useState(false);
  const [predictionWindow, setPredictionWindow] =
    useState<PredictionOpenPayload | null>(null);
  const [lastScored, setLastScored] = useState<PredictionScoredPayload | null>(
    null
  );
  const [initialSince, setInitialSince] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const currentCycleRef = useRef<number | null>(null);
  const isChatTabOpenRef = useRef(false);

  const refreshMatch = useCallback(async () => {
    try {
      const { matches } = await matchesService.getMatches();
      const selected =
        matches.find((item) => item.id === DEMO_MATCH_ID) ??
        matches[0] ??
        null;

      if (selected) {
        currentCycleRef.current = selected.currentCycle;
        setMatch(selected);
      }
      return selected;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadInitialMatch() {
      try {
        setError(null);
        const { matches } = await matchesService.getMatches();
        if (cancelled) return;

        const selected =
          matches.find((item) => item.id === DEMO_MATCH_ID) ??
          matches[0] ??
          null;

        setMatch(selected);
        if (selected) {
          currentCycleRef.current = selected.currentCycle;
          // Fetch only current-cycle balls using cycleStartSeq
          setInitialSince(selected.cycleStartSeq ?? 0);

          // Recover active prediction window on page reload
          if (
            selected.predictionStatus === "OPEN" &&
            selected.predictionLocksAt &&
            new Date(selected.predictionLocksAt).getTime() > Date.now()
          ) {
            setPredictionWindow({
              matchId: selected.id,
              cycle: selected.currentCycle,
              innings: 1,
              overNumber: Math.floor(selected.legalBalls / 6),
              locksAt: selected.predictionLocksAt,
            });
          }

          // Load initial leaderboard and latest 30 chat messages in parallel
          const [lbResult, chatResult] = await Promise.allSettled([
            predictionsService.getLeaderboard(selected.id),
            chatService.getMessages(selected.id),
          ]);

          if (!cancelled) {
            if (lbResult.status === "fulfilled") {
              setLeaderboard(lbResult.value.entries);
            }
            if (chatResult.status === "fulfilled") {
              setChatMessages(
                chatResult.value.messages.slice(-MAX_CHAT_MESSAGES)
              );
            }
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(getApiErrorMessage(err, "Failed to load match info."));
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    loadInitialMatch();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleBall = useCallback(
    (ball: BallEvent) => {
      const isCycleRollover =
        currentCycleRef.current !== null &&
        ball.cycle > currentCycleRef.current;

      if (isCycleRollover) {
        currentCycleRef.current = ball.cycle;
        // Start fresh feed for the new cycle, capped to latest balls
        setBalls([ball]);
      } else {
        setBalls((prev) => {
          if (prev.some((existing) => existing.seq === ball.seq)) return prev;
          return [ball, ...prev]
            .sort((a, b) => b.seq - a.seq)
            .slice(0, MAX_FEED_BALLS);
        });
      }

      // Instant local scoreboard update
      setMatch((prev) => (prev ? applyBallToMatch(prev, ball) : prev));

      // Also confirm exact DB state on cycle rollover
      if (isCycleRollover) {
        void refreshMatch();
      }
    },
    [refreshMatch]
  );

  const handlePredictionOpen = useCallback((payload: PredictionOpenPayload) => {
    setPredictionWindow(payload);
  }, []);

  const handlePredictionLocked = useCallback(() => {
    setPredictionWindow(null);
  }, []);

  const handlePredictionScored = useCallback(
    (payload: PredictionScoredPayload) => {
      setLastScored(payload);
    },
    []
  );

  const handleLeaderboardUpdate = useCallback(
    (payload: { matchId: string; entries: LeaderboardEntry[] }) => {
      setLeaderboard(payload.entries);
    },
    []
  );

  const handleChatMessage = useCallback((message: ChatMessage) => {
    setChatMessages((prev) => {
      if (prev.some((existing) => existing.id === message.id)) return prev;
      return [...prev, message].slice(-MAX_CHAT_MESSAGES);
    });

    if (!isChatTabOpenRef.current) {
      setHasUnreadChat(true);
    }
  }, []);

  const handleChatTabOpen = useCallback(() => {
    setHasUnreadChat(false);
  }, []);

  const handleChatTabChange = useCallback((isOpen: boolean) => {
    isChatTabOpenRef.current = isOpen;
  }, []);

  const handleBallCommentary = useCallback((payload: BallCommentaryPayload) => {
    setBalls((prev) =>
      prev.map((ball) =>
        ball.id === payload.ballId || ball.seq === payload.seq
          ? {
              ...ball,
              commentary: {
                content: payload.content,
                status: payload.status,
                generatedAt: payload.generatedAt,
              },
            }
          : ball
      )
    );
  }, []);

  const { isConnected, socketError } = useMatchSocket({
    matchId: match?.id ?? null,
    initialSince: initialSince ?? 0,
    enabled: Boolean(match) && initialSince !== null,
    onBall: handleBall,
    onPredictionOpen: handlePredictionOpen,
    onPredictionLocked: handlePredictionLocked,
    onPredictionScored: handlePredictionScored,
    onLeaderboardUpdate: handleLeaderboardUpdate,
    onChatMessage: handleChatMessage,
    onBallCommentary: handleBallCommentary,
  });

  return (
    <div className="min-h-dvh bg-background">
      <DashboardHeader isConnected={isConnected} />

      <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-6">
          <div className="flex min-w-0 flex-col gap-5">
            {isLoading ? (
              <ScoreboardSkeleton />
            ) : error ? (
              <Card className="border-destructive/30 bg-destructive/5 shadow-sm">
                <CardContent className="py-6 text-center text-sm text-destructive">
                  {error}
                </CardContent>
              </Card>
            ) : match ? (
              <ScoreboardCard match={match} />
            ) : (
              <Card className="border-border/80 bg-card shadow-sm">
                <CardContent className="py-8 text-center text-sm text-muted-foreground">
                  No active match found.
                </CardContent>
              </Card>
            )}

            {socketError && (
              <p
                role="alert"
                className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
              >
                {socketError}
              </p>
            )}

            <DashboardTabs
              matchId={match?.id ?? null}
              balls={balls}
              predictionWindow={predictionWindow}
              lastScored={lastScored}
              chatMessages={chatMessages}
              hasUnreadChat={hasUnreadChat}
              onChatTabOpen={handleChatTabOpen}
              onChatTabChange={handleChatTabChange}
              onChatMessageReceived={handleChatMessage}
            />
          </div>

          <aside aria-label="Prediction leaderboard">
            <PredictionsLeaderboard entries={leaderboard} />
          </aside>
        </div>
      </main>
    </div>
  );
}

function ScoreboardSkeleton() {
  return (
    <Card className="border-border/80 bg-card shadow-sm [--card-spacing:--spacing(5)] sm:[--card-spacing:--spacing(6)]">
      <CardContent className="flex flex-col gap-5">
        <div className="flex items-center justify-between">
          <div className="h-4 w-40 animate-pulse rounded bg-muted" />
          <div className="h-6 w-16 animate-pulse rounded-full bg-muted" />
        </div>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="size-11 animate-pulse rounded-xl bg-muted sm:size-13" />
            <div className="flex flex-col gap-1.5">
              <div className="h-4 w-12 animate-pulse rounded bg-muted" />
              <div className="h-3 w-16 animate-pulse rounded bg-muted" />
            </div>
          </div>
          <div className="flex flex-col items-center gap-2">
            <div className="h-9 w-24 animate-pulse rounded bg-muted" />
            <div className="h-3 w-32 animate-pulse rounded bg-muted" />
          </div>
          <div className="flex items-center justify-end gap-3">
            <div className="flex flex-col items-end gap-1.5">
              <div className="h-4 w-12 animate-pulse rounded bg-muted" />
              <div className="h-3 w-8 animate-pulse rounded bg-muted" />
            </div>
            <div className="size-11 animate-pulse rounded-xl bg-muted sm:size-13" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
