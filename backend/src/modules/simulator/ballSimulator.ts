import { prisma } from "../../lib/prisma.js";
import { MatchStatus } from "../../../generated/prisma/enums.js";
import type { Ball, Match } from "../../../generated/prisma/client.js";
import { getNextDelivery } from "./ballScript.js";

const DEMO_MATCH_ID = "demo";
const TICK_INTERVAL_MS = 3000;
const MAX_OVERS = 5;
const MAX_WICKETS = 10;

type BallCreatedHandler = (ball: Ball, match: Match) => void | Promise<void>;

let timer: NodeJS.Timeout | null = null;
let isRunning = false;
let isTicking = false;
let onBallCreated: BallCreatedHandler | null = null;

function clearTimer(): void {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
}

function scheduleNextTick(): void {
  clearTimer();
  if (!isRunning) return;

  timer = setTimeout(async () => {
    await ballSimulator.tick();
    scheduleNextTick();
  }, TICK_INTERVAL_MS);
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
      scheduleNextTick();
      console.log(
        `[Simulator] Auto-started demo match at seq=${match.currentSeq}, cycle=${match.currentCycle}`,
      );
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

    return prisma.match.update({
      where: { id: DEMO_MATCH_ID },
      data: { status: MatchStatus.PAUSED },
    });
  },

  /**
   * Advances to the next cycle and resets scoreboard counters while keeping all Ball rows intact.
   */
  async reset(resume = true): Promise<Match> {
    isRunning = false;
    clearTimer();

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
        status: resume ? MatchStatus.LIVE : MatchStatus.PAUSED,
      },
    });

    if (resume) {
      isRunning = true;
      scheduleNextTick();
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
              }
            : {
                currentSeq: nextSeq,
                totalRuns: newTotalRuns,
                wickets: newWickets,
                legalBalls: newLegalBalls,
              },
        });

        return { ball, match: updatedMatch, cycleEnded };
      });

      if (!result) return null;

      if (result.cycleEnded) {
        console.log(
          `[Simulator] Cycle completed at seq=${result.ball.seq}. Starting cycle ${result.match.currentCycle}`,
        );
      }

      if (onBallCreated) {
        try {
          await onBallCreated(result.ball, result.match);
        } catch (hookError) {
          console.error("[Simulator] onBallCreated hook failed:", hookError);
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
