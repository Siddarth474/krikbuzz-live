import {
  Queue,
  createPostgresBackend,
  type PostgresConnectionOptions,
} from "bullmq";

export interface CommentaryJobData {
  ballId: string;
  matchId: string;
  seq: number;
  overNumber: number;
  ballNumber: number;
  batterName: string;
  bowlerName: string;
  batterRuns: number;
  extras: number;
  totalRuns: number;
  isWicket: boolean;
  isLegal: boolean;
}

export const bullmqConnection: PostgresConnectionOptions = {
  connectionString: process.env.DATABASE_URL,
  schema: "bullmq",
  ssl: { rejectUnauthorized: false },
  migrate: true,
};

export const commentaryQueue = new Queue(
  "ball-commentary",
  { connection: bullmqConnection },
  createPostgresBackend,
);

export async function enqueueBallCommentary(
  data: CommentaryJobData,
): Promise<void> {
  await commentaryQueue.add("generate", data, {
    jobId: `commentary-${data.ballId}`,
    attempts: 2,
    backoff: { type: "exponential", delay: 2000 },
    removeOnComplete: 100,
    removeOnFail: 200,
  });
}
