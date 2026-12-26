import { prisma } from "../../lib/prisma.js";
import {
  MatchStatus,
  PredictionStatus,
} from "../../../generated/prisma/enums.js";
import type { Ball, Match } from "../../../generated/prisma/client.js";
import {
  broadcastLeaderboard,
  broadcastPredictionLocked,
  broadcastPredictionOpen,
  broadcastPredictionScored,
} from "../../lib/socket.js";
import { predictionsServices } from "../predictions/predictions.service.js";
import { getNextDelivery } from "./ballScript.js";

const DEMO_MATCH_ID = "demo";
const TICK_INTERVAL_MS = 3000;
const PREDICTION_WINDOW_MS = 20_000;
const DEFAULT_INNINGS = 1;
const MAX_OVERS = 5;
const MAX_WICKETS = 10;

type BallCreatedHandler = (ball: Ball, match: Match) => void | Promise<void>;

let timer: NodeJS.Timeout | null = null;
let predictionTimer: NodeJS.Timeout | null = null;
let isRunning = false;
let isTicking = false;
let onBallCreated: BallCreatedHandler | null = null;

function clearTimer(): void {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
}

function clearPredictionTimer(): void {
  if (predictionTimer) {
    clearTimeout(predictionTimer);
    predictionTimer = null;
  }
}

function scheduleNextTick(): void {
  clearTimer();
  if (!isRunning || predictionTimer) return;

  timer = setTimeout(async () => {
    await ballSimulator.tick();
    scheduleNextTick();
  }, TICK_INTERVAL_MS);
}

async function lockAndResume(): Promise<void> {
  clearPredictionTimer();

  try {
    const match = await prisma.match.update({
      where: { id: DEMO_MATCH_ID },
      data: {
        predictionStatus: PredictionStatus.LOCKED,
        predictionLocksAt: null,
      },
    });

    broadcastPredictionLocked({
      matchId: match.id,
      cycle: match.currentCycle,
      innings: DEFAULT_INNINGS,
      overNumber: Math.floor(match.legalBalls / 6),
    });

    console.log(
      `[Simulator] Prediction window locked. Resuming over ${Math.floor(match.legalBalls / 6)} (cycle ${match.currentCycle})`,
    );

    if (isRunning && match.status === MatchStatus.LIVE) {
      scheduleNextTick();
    }
  } catch (error) {
    console.error("[Simulator] Failed to lock prediction window:", error);
    if (isRunning) {
      scheduleNextTick();
    }
  }
}

async function openPredictionWindow(
  matchId: string,
  cycle: number,
  nextOverNumber: number,
): Promise<void> {
  clearTimer();
  clearPredictionTimer();

  const locksAt = new Date(Date.now() + PREDICTION_WINDOW_MS);

  await prisma.match.update({
    where: { id: matchId },
    data: {
      predictionStatus: PredictionStatus.OPEN,
      predictionLocksAt: locksAt,
    },
  });

  broadcastPredictionOpen({
    matchId,
    cycle,
    innings: DEFAULT_INNINGS,
    overNumber: nextOverNumber,
    locksAt: locksAt.toISOString(),
  });

  console.log(
    `[Simulator] Prediction window OPEN for over ${nextOverNumber} (cycle ${cycle}) until ${locksAt.toISOString()}`,
  );

  predictionTimer = setTimeout(() => {
    void lockAndResume();
  }, PREDICTION_WINDOW_MS);
}

export const ballSimulator = {
  /**
   * Optional hook invoked after each ball commits (for Socket.IO & BullMQ later).
   */
  setOnBallCreated(handler: BallCreatedHandler | null): void {
    onBallCreated = handler;
  },

  /**
   * Ensures the "demo" match exists and auto-starts in LIVE mode on server boot.
   */
  async init(): Promise<Match> {
    const match = await prisma.match.upsert({
      where: { id: DEMO_MATCH_ID },
      update: { status: MatchStatus.LIVE },
      create: {
        id: DEMO_MATCH_ID,
        teamA: "India XI",
        teamB: "World XI",
        status: MatchStatus.LIVE,
        currentSeq: 0,
        currentCycle: 1,
        totalRuns: 0,
        wickets: 0,
        legalBalls: 0,
      },
    });

    if (!isRunning) {
      isRunning = true;

      if (
        match.predictionStatus === PredictionStatus.OPEN &&
        match.predictionLocksAt
      ) {
        const remainingMs = match.predictionLocksAt.getTime() - Date.now();
        if (remainingMs > 0) {
          predictionTimer = setTimeout(() => {
            void lockAndResume();
          }, remainingMs);
          console.log(
            `[Simulator] Resuming open prediction window (${remainingMs}ms remaining)`,
          );
        } else {
          await lockAndResume();
        }
      } else if (match.legalBalls === 0) {
        await openPredictionWindow(match.id, match.currentCycle, 0);
      } else {
        scheduleNextTick();
        console.log(
          `[Simulator] Auto-started demo match at seq=${match.currentSeq}, cycle=${match.currentCycle}`,
        );
      }
    }

    return match;
  },

  async start(): Promise<Match> {
    const match = await prisma.match.upsert({
      where: { id: DEMO_MATCH_ID },
      update: { status: MatchStatus.LIVE },
      create: {
        id: DEMO_MATCH_ID,
        teamA: "India XI",
        teamB: "World XI",
        status: MatchStatus.LIVE,
      },
    });

    if (!isRunning) {
      isRunning = true;
      scheduleNextTick();
    }

    return match;
  },

  async pause(): Promise<Match> {
    isRunning = false;
    clearTimer();
    clearPredictionTimer();

    return prisma.match.update({
      where: { id: DEMO_MATCH_ID },
      data: {
        status: MatchStatus.PAUSED,
        predictionStatus: PredictionStatus.LOCKED,
        predictionLocksAt: null,
      },
    });
  },

  /**
   * Advances to the next cycle and resets scoreboard counters while keeping all Ball rows intact.
   */
  async reset(resume = true): Promise<Match> {
    isRunning = false;
    clearTimer();
    clearPredictionTimer();

    const current = await prisma.match.findUnique({
      where: { id: DEMO_MATCH_ID },
      select: { currentSeq: true },
    });

    const updated = await prisma.match.update({
      where: { id: DEMO_MATCH_ID },
      data: {
        currentCycle: { increment: 1 },
        cycleStartSeq: current?.currentSeq ?? 0,
        totalRuns: 0,
        wickets: 0,
        legalBalls: 0,
        predictionStatus: PredictionStatus.LOCKED,
        predictionLocksAt: null,
        status: resume ? MatchStatus.LIVE : MatchStatus.PAUSED,
      },
    });

    if (resume) {
      isRunning = true;
      await openPredictionWindow(updated.id, updated.currentCycle, 0);
    }

    return updated;
  },

  async tick(): Promise<{ ball: Ball; match: Match } | null> {
    if (isTicking) return null;
    isTicking = true;

    try {
      const result = await prisma.$transaction(async (tx) => {
        const match = await tx.match.findUnique({
          where: { id: DEMO_MATCH_ID },
        });

        if (!match || match.status !== MatchStatus.LIVE) {
          return null;
        }

        const nextSeq = match.currentSeq + 1;
        const delivery = getNextDelivery(match.currentSeq);

        const overNumber = Math.floor(match.legalBalls / 6);
        const ballNumber = (match.legalBalls % 6) + 1;
        const totalRunsForBall = delivery.batterRuns + delivery.extras;

        const ball = await tx.ball.create({
          data: {
            matchId: match.id,
            seq: nextSeq,
            cycle: match.currentCycle,
            overNumber,
            ballNumber,
            batterName: delivery.batterName,
            bowlerName: delivery.bowlerName,
            batterRuns: delivery.batterRuns,
            extras: delivery.extras,
            totalRuns: totalRunsForBall,
            isWicket: delivery.isWicket,
            isLegal: delivery.isLegal,
          },
        });

        const newTotalRuns = match.totalRuns + totalRunsForBall;
        const newWickets = match.wickets + (delivery.isWicket ? 1 : 0);
        const newLegalBalls = match.legalBalls + (delivery.isLegal ? 1 : 0);
        const overCompleted = delivery.isLegal && newLegalBalls % 6 === 0;

        const cycleEnded =
          newLegalBalls >= MAX_OVERS * 6 || newWickets >= MAX_WICKETS;

        const updatedMatch = await tx.match.update({
          where: { id: match.id },
          data: cycleEnded
            ? {
                currentSeq: nextSeq,
                currentCycle: match.currentCycle + 1,
                cycleStartSeq: nextSeq,
                totalRuns: 0,
                wickets: 0,
                legalBalls: 0,
                predictionStatus: PredictionStatus.LOCKED,
                predictionLocksAt: null,
              }
            : {
                currentSeq: nextSeq,
                totalRuns: newTotalRuns,
                wickets: newWickets,
                legalBalls: newLegalBalls,
              },
        });

        return {
          ball,
          match: updatedMatch,
          cycleEnded,
          overCompleted,
          completedCycle: match.currentCycle,
          completedOverNumber: overNumber,
          nextOverNumber: Math.floor(newLegalBalls / 6),
        };
      });

      if (!result) return null;

      if (onBallCreated) {
        try {
          await onBallCreated(result.ball, result.match);
        } catch (hookError) {
          console.error("[Simulator] onBallCreated hook failed:", hookError);
        }
      }

      if (result.overCompleted) {
        try {
          const scored = await predictionsServices.scoreOver(
            result.ball.matchId,
            result.completedCycle,
            DEFAULT_INNINGS,
            result.completedOverNumber,
          );
          broadcastPredictionScored(scored);

          const { entries } = await predictionsServices.getLeaderboard(
            result.ball.matchId,
          );
          broadcastLeaderboard(result.ball.matchId, entries);
        } catch (scoreError) {
          console.error(
            "[Simulator] Failed to score over predictions:",
            scoreError,
          );
        }

        // Open 15s prediction window for the upcoming over (or over 0 of next cycle)
        if (!result.cycleEnded && isRunning) {
          await openPredictionWindow(
            result.ball.matchId,
            result.completedCycle,
            result.nextOverNumber,
          );
        }
      }

      if (result.cycleEnded) {
        console.log(
          `[Simulator] Cycle completed at seq=${result.ball.seq}. Starting cycle ${result.match.currentCycle}`,
        );
        if (isRunning) {
          await openPredictionWindow(
            result.ball.matchId,
            result.match.currentCycle,
            0,
          );
        }
      }

      return { ball: result.ball, match: result.match };
    } catch (error) {
      console.error("[Simulator] Tick failed:", error);
      return null;
    } finally {
      isTicking = false;
    }
  },

  shutdown(): void {
    isRunning = false;
    clearTimer();
    clearPredictionTimer();
  },

  async getStatus() {
    const match = await prisma.match.findUnique({
      where: { id: DEMO_MATCH_ID },
    });

    return {
      running: isRunning,
      intervalMs: TICK_INTERVAL_MS,
      maxOvers: MAX_OVERS,
      match,
    };
  },
};
