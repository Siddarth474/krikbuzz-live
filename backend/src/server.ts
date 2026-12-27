import "dotenv/config";
import { createServer } from "node:http";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { authRouter } from "./modules/auth/auth.route.js";
import { matchesRouter } from "./modules/matches/matches.route.js";
import { ballSimulator } from "./modules/simulator/ballSimulator.js";
import { commentaryQueue, enqueueBallCommentary } from "./lib/bullmq.js";
import {
  commentaryWorker,
  flushCommentaryBatch,
} from "./modules/queues/commentary.worker.js";
import { broadcastBall, initSocket } from "./lib/socket.js";
import { ApiResponse } from "./utils/apiResponse.js";
import { errorHandler } from "./middlewares/errorHandler.js";

const app = express();
const httpServer = createServer(app);
const io = initSocket(httpServer);

ballSimulator.setOnBallCreated((ball) => {
  broadcastBall(ball);
  void enqueueBallCommentary({
    ballId: ball.id,
    matchId: ball.matchId,
    seq: ball.seq,
    overNumber: ball.overNumber,
    ballNumber: ball.ballNumber,
    batterName: ball.batterName,
    bowlerName: ball.bowlerName,
    batterRuns: ball.batterRuns,
    extras: ball.extras,
    totalRuns: ball.totalRuns,
    isWicket: ball.isWicket,
    isLegal: ball.isLegal,
  }).catch((err) => {
    console.error("[CommentaryQueue] Failed to enqueue ball:", err);
  });
});

const PORT = Number(process.env.PORT) || 5001; 

const allowedOrigins = (process.env.FRONTEND_URL ?? "")
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/+$/, "");
      if (allowedOrigins.includes(normalized)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  }),
);
app.use(express.json());
app.use(cookieParser());

app.get("/health", (_req, res) => {
  res
    .status(200)
    .json(new ApiResponse(200, { status: "ok" }, "Server is healthy"));
});

app.use("/api/auth", authRouter);
app.use("/api/matches", matchesRouter);

app.use(errorHandler);

httpServer.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  ballSimulator.init().catch((err) => {
    console.error("[Simulator] Failed to initialize demo match:", err);
  });
});

const handleShutdown = async () => {
  ballSimulator.shutdown();
  await flushCommentaryBatch().catch(() => undefined);
  await Promise.allSettled([commentaryWorker.close(), commentaryQueue.close()]);
  io.close(() => {
    httpServer.close(() => process.exit(0));
  });
};

process.on("SIGINT", handleShutdown);
process.on("SIGTERM", handleShutdown);
