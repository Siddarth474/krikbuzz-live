import type { Server as HttpServer } from "node:http";
import { Server } from "socket.io";
import type { Ball } from "../../generated/prisma/client.js";
import type { CommentaryStatus } from "../../generated/prisma/enums.js";
import { matchesServices } from "../modules/matches/matches.service.js";
import type { LeaderboardEntry } from "../modules/predictions/predictions.service.js";
import { ApiError } from "../utils/apiError.js";

export interface BallCommentarySummary {
  content: string | null;
  status: CommentaryStatus;
  generatedAt: Date | null;
}

export interface BallWithCommentary extends Ball {
  commentary?: BallCommentarySummary | null;
}

export interface BallMessage extends BallWithCommentary {
  type: "ball";
}

interface ClientSyncState {
  isSyncing: boolean;
  buffer: BallMessage[];
  lastSentSeq: number;
}

let io: Server | null = null;
const clients = new Map<string, ClientSyncState>();

function getRoomName(matchId: string): string {
  return `match:${matchId}`;
}

function formatBallMessage(ball: BallWithCommentary): BallMessage {
  return {
    type: "ball",
    ...ball,
  };
}

function parseQueryString(value: unknown): string | undefined {
  if (typeof value === "string") return value.trim();
  return undefined;
}

export function initSocket(httpServer: HttpServer): Server {
  io = new Server(httpServer, {
    path: "/ws",
    cors: {
      origin: true,
      credentials: true,
    },
  });

  io.on("connection", async (socket) => {
    console.log(`[Socket] Client connected: ${socket.id}`);

    const matchId = parseQueryString(socket.handshake.query.matchId);
    const rawSince = parseQueryString(socket.handshake.query.since);

    if (!matchId) {
      socket.emit("error", { message: "matchId query parameter is required" });
      socket.disconnect(true);
      return;
    }

    const since = rawSince === undefined || rawSince === "" ? 0 : Number(rawSince);
    if (!Number.isInteger(since) || since < 0) {
      socket.emit("error", {
        message: "since query parameter must be a non-negative integer",
      });
      socket.disconnect(true);
      return;
    }

    const state: ClientSyncState = {
      isSyncing: true,
      buffer: [],
      lastSentSeq: since,
    };
    clients.set(socket.id, state);

    socket.on("disconnect", (reason) => {
      clients.delete(socket.id);
      console.log(`[Socket] Client disconnected: ${socket.id} (${reason})`);
    });

    // 1. Join room before querying DB so no live ball is missed
    const room = getRoomName(matchId);
    await socket.join(room);

    try {
      // 2. Replay missed balls from PostgreSQL in ascending seq order
      const { balls } = await matchesServices.getBallsSince(matchId, since);

      if (!socket.connected) return;

      for (const ball of balls) {
        if (ball.seq > state.lastSentSeq) {
          socket.emit("ball", formatBallMessage(ball));
          state.lastSentSeq = ball.seq;
        }
      }

      // 3. Flush buffered live balls, skipping any already sent in replay
      const buffered = state.buffer.sort((a, b) => a.seq - b.seq);
      state.buffer = [];

      for (const msg of buffered) {
        if (msg.seq > state.lastSentSeq) {
          socket.emit("ball", msg);
          state.lastSentSeq = msg.seq;
        }
      }

      // 4. Switch to live mode
      state.isSyncing = false;
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : "Failed to sync match balls";
      socket.emit("error", { message });
      clients.delete(socket.id);
      socket.disconnect(true);
    }
  });

  return io;
}

export function broadcastBall(ball: BallWithCommentary): void {
  if (!io) return;

  const room = getRoomName(ball.matchId);
  const socketIds = io.sockets.adapter.rooms.get(room);
  if (!socketIds || socketIds.size === 0) return;

  const message = formatBallMessage(ball);

  for (const socketId of socketIds) {
    const state = clients.get(socketId);
    const socket = io.sockets.sockets.get(socketId);
    if (!state || !socket) continue;

    if (state.isSyncing) {
      state.buffer.push(message);
    } else if (message.seq > state.lastSentSeq) {
      socket.emit("ball", message);
      state.lastSentSeq = message.seq;
    }
  }
}

export interface PredictionOpenPayload {
  matchId: string;
  cycle: number;
  innings: number;
  overNumber: number;
  locksAt: string;
}

export interface PredictionLockedPayload {
  matchId: string;
  cycle: number;
  innings: number;
  overNumber: number;
}

export interface PredictionScoredPayload {
  matchId: string;
  cycle: number;
  innings: number;
  overNumber: number;
  actualRuns: number;
  actualBucket: string;
  scoredCount: number;
}

export function broadcastPredictionOpen(payload: PredictionOpenPayload): void {
  if (!io) return;
  io.to(getRoomName(payload.matchId)).emit("prediction:open", payload);
}

export function broadcastPredictionLocked(
  payload: PredictionLockedPayload,
): void {
  if (!io) return;
  io.to(getRoomName(payload.matchId)).emit("prediction:locked", payload);
}

export function broadcastPredictionScored(
  payload: PredictionScoredPayload,
): void {
  if (!io) return;
  io.to(getRoomName(payload.matchId)).emit("prediction:scored", payload);
}

export function broadcastLeaderboard(
  matchId: string,
  entries: LeaderboardEntry[],
): void {
  if (!io) return;
  io.to(getRoomName(matchId)).emit("leaderboard:update", { matchId, entries });
}

export interface ChatMessagePayload {
  id: string;
  matchId: string;
  userId: string;
  userName: string;
  text: string;
  createdAt: string;
}

export function broadcastChatMessage(payload: ChatMessagePayload): void {
  if (!io) return;
  io.to(getRoomName(payload.matchId)).emit("chat:message", payload);
}

export interface BallCommentaryPayload {
  ballId: string;
  matchId: string;
  seq: number;
  content: string | null;
  status: "GENERATED" | "FAILED";
  generatedAt: string | null;
}

export function broadcastBallCommentary(payload: BallCommentaryPayload): void {
  if (!io) return;
  io.to(getRoomName(payload.matchId)).emit("ball:commentary", payload);
}

export function getIO(): Server {
  if (!io) {
    throw new Error("Socket.IO has not been initialized");
  }
  return io;
}
