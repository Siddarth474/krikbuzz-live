import { Worker, createPostgresBackend } from "bullmq";
import { CommentaryStatus } from "../../../generated/prisma/enums.js";
import {
  bullmqConnection,
  type CommentaryJobData,
} from "../../lib/bullmq.js";
import { prisma } from "../../lib/prisma.js";
import { broadcastBallCommentary } from "../../lib/socket.js";
import { aiServices } from "../ai/ai.service.js";

const BATCH_SIZE = 4;
const BATCH_MAX_WAIT_MS = 10_000;
const MAX_BATCH_ATTEMPTS = 2;
const RETRY_DELAY_MS = 2000;

const pendingBatch: CommentaryJobData[] = [];
let flushTimer: NodeJS.Timeout | null = null;
let isFlushing = false;

function clearFlushTimer(): void {
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function markBallFailed(ball: CommentaryJobData): Promise<void> {
  await prisma.commentary.upsert({
    where: { ballId: ball.ballId },
    update: {
      content: null,
      status: CommentaryStatus.FAILED,
      generatedAt: null,
    },
    create: {
      ballId: ball.ballId,
      content: null,
      status: CommentaryStatus.FAILED,
      generatedAt: null,
    },
  });

  broadcastBallCommentary({
    ballId: ball.ballId,
    matchId: ball.matchId,
    seq: ball.seq,
    content: null,
    status: "FAILED",
    generatedAt: null,
  });
}

async function processBatch(batch: CommentaryJobData[]): Promise<void> {
  let commentaryMap: Map<string, string> | null = null;

  for (let attempt = 1; attempt <= MAX_BATCH_ATTEMPTS; attempt++) {
    try {
      commentaryMap = await aiServices.generateBallCommentariesBatch(batch);
      break;
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      console.warn(
        `[CommentaryWorker] Batch attempt ${attempt}/${MAX_BATCH_ATTEMPTS} failed (${batch.length} balls): ${msg}`,
      );
      if (attempt < MAX_BATCH_ATTEMPTS) {
        await sleep(RETRY_DELAY_MS * attempt);
      }
    }
  }

  for (const ball of batch) {
    const line = commentaryMap?.get(ball.ballId)?.trim();
    if (!line) {
      try {
        await markBallFailed(ball);
      } catch (dbErr) {
        console.error("[CommentaryWorker] Failed to mark ball FAILED:", dbErr);
      }
      continue;
    }

    try {
      const generatedAt = new Date();
      await prisma.commentary.upsert({
        where: { ballId: ball.ballId },
        update: {
          content: line,
          status: CommentaryStatus.GENERATED,
          generatedAt,
        },
        create: {
          ballId: ball.ballId,
          content: line,
          status: CommentaryStatus.GENERATED,
          generatedAt,
        },
      });

      broadcastBallCommentary({
        ballId: ball.ballId,
        matchId: ball.matchId,
        seq: ball.seq,
        content: line,
        status: "GENERATED",
        generatedAt: generatedAt.toISOString(),
      });
    } catch (dbErr) {
      console.error("[CommentaryWorker] Failed to save commentary:", dbErr);
    }
  }
}

export async function flushCommentaryBatch(): Promise<void> {
  clearFlushTimer();
  if (isFlushing || pendingBatch.length === 0) return;

  isFlushing = true;
  const batch = pendingBatch.splice(0, BATCH_SIZE);

  try {
    await processBatch(batch);
  } finally {
    isFlushing = false;
    if (pendingBatch.length >= BATCH_SIZE) {
      void flushCommentaryBatch();
    } else if (pendingBatch.length > 0) {
      scheduleFlush();
    }
  }
}

function scheduleFlush(): void {
  if (flushTimer) return;
  flushTimer = setTimeout(() => {
    void flushCommentaryBatch();
  }, BATCH_MAX_WAIT_MS);
}

export const commentaryWorker = new Worker(
  "ball-commentary",
  async (job) => {
    const ball = job.data as CommentaryJobData;

    await prisma.commentary.upsert({
      where: { ballId: ball.ballId },
      update: {},
      create: {
        ballId: ball.ballId,
        status: CommentaryStatus.PENDING,
      },
    });

    pendingBatch.push(ball);

    if (pendingBatch.length >= BATCH_SIZE) {
      void flushCommentaryBatch();
    } else {
      scheduleFlush();
    }
  },
  {
    connection: bullmqConnection,
    concurrency: 1,
    limiter: {
      max: 20,
      duration: 60_000,
    },
  },
  createPostgresBackend,
);

commentaryWorker.on("failed", (job, err) => {
  console.error(`[CommentaryWorker] Job ${job?.id} failed:`, err.message);
});
