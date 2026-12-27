"use client";

import { useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import type {
  BallCommentaryPayload,
  BallEvent,
} from "@/components/dashboard/types";
import type { ChatMessage } from "@/services/chat.service";
import type {
  LeaderboardEntry,
  PredictionLockedPayload,
  PredictionOpenPayload,
  PredictionScoredPayload,
} from "@/services/predictions.service";

interface BallMessage extends BallEvent {
  type: "ball";
}

interface LeaderboardUpdatePayload {
  matchId: string;
  entries: LeaderboardEntry[];
}

interface UseMatchSocketOptions {
  matchId: string | null;
  initialSince?: number;
  enabled?: boolean;
  onBall: (ball: BallEvent) => void;
  onPredictionOpen?: (payload: PredictionOpenPayload) => void;
  onPredictionLocked?: (payload: PredictionLockedPayload) => void;
  onPredictionScored?: (payload: PredictionScoredPayload) => void;
  onLeaderboardUpdate?: (payload: LeaderboardUpdatePayload) => void;
  onChatMessage?: (message: ChatMessage) => void;
  onBallCommentary?: (payload: BallCommentaryPayload) => void;
}

export function useMatchSocket({
  matchId,
  initialSince = 0,
  enabled = true,
  onBall,
  onPredictionOpen,
  onPredictionLocked,
  onPredictionScored,
  onLeaderboardUpdate,
  onChatMessage,
  onBallCommentary,
}: UseMatchSocketOptions) {
  const [isConnected, setIsConnected] = useState(false);
  const [socketError, setSocketError] = useState<string | null>(null);

  const lastSeqRef = useRef<number>(initialSince);
  const seenSeqRef = useRef<Set<number>>(new Set());

  const onBallRef = useRef(onBall);
  const onPredictionOpenRef = useRef(onPredictionOpen);
  const onPredictionLockedRef = useRef(onPredictionLocked);
  const onPredictionScoredRef = useRef(onPredictionScored);
  const onLeaderboardUpdateRef = useRef(onLeaderboardUpdate);
  const onChatMessageRef = useRef(onChatMessage);
  const onBallCommentaryRef = useRef(onBallCommentary);

  useEffect(() => {
    onBallRef.current = onBall;
  }, [onBall]);

  useEffect(() => {
    onPredictionOpenRef.current = onPredictionOpen;
  }, [onPredictionOpen]);

  useEffect(() => {
    onPredictionLockedRef.current = onPredictionLocked;
  }, [onPredictionLocked]);

  useEffect(() => {
    onPredictionScoredRef.current = onPredictionScored;
  }, [onPredictionScored]);

  useEffect(() => {
    onLeaderboardUpdateRef.current = onLeaderboardUpdate;
  }, [onLeaderboardUpdate]);

  useEffect(() => {
    onChatMessageRef.current = onChatMessage;
  }, [onChatMessage]);

  useEffect(() => {
    onBallCommentaryRef.current = onBallCommentary;
  }, [onBallCommentary]);

  useEffect(() => {
    if (!enabled || !matchId) return;

    const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL;
    if (!backendUrl) {
      return;
    }

    // Use only the origin so a trailing "/api" path isn't treated as a Socket.IO namespace
    const backendOrigin = new URL(backendUrl).origin;

    lastSeqRef.current = initialSince;
    seenSeqRef.current.clear();

    const socket: Socket = io(backendOrigin, {
      path: "/ws",
      query: {
        matchId,
        since: String(lastSeqRef.current),
      },
      withCredentials: true,
      autoConnect: true,
      reconnection: true,
    });

    socket.on("connect", () => {
      setIsConnected(true);
      setSocketError(null);
    });

    socket.on("disconnect", () => {
      setIsConnected(false);
    });

    socket.on("connect_error", () => {
      setIsConnected(false);
    });

    socket.on("error", (payload: { message?: string } | undefined) => {
      if (payload?.message) {
        setSocketError(payload.message);
      }
    });

    socket.on("ball", (message: BallMessage) => {
      if (message?.type !== "ball" || typeof message.seq !== "number") return;
      if (seenSeqRef.current.has(message.seq)) return;

      seenSeqRef.current.add(message.seq);
      if (message.seq > lastSeqRef.current) {
        lastSeqRef.current = message.seq;
      }

      onBallRef.current(message);
    });

    socket.on("prediction:open", (payload: PredictionOpenPayload) => {
      onPredictionOpenRef.current?.(payload);
    });

    socket.on("prediction:locked", (payload: PredictionLockedPayload) => {
      onPredictionLockedRef.current?.(payload);
    });

    socket.on("prediction:scored", (payload: PredictionScoredPayload) => {
      onPredictionScoredRef.current?.(payload);
    });

    socket.on("leaderboard:update", (payload: LeaderboardUpdatePayload) => {
      onLeaderboardUpdateRef.current?.(payload);
    });

    socket.on("chat:message", (payload: ChatMessage) => {
      onChatMessageRef.current?.(payload);
    });

    socket.on("ball:commentary", (payload: BallCommentaryPayload) => {
      onBallCommentaryRef.current?.(payload);
    });

    // Ensure auto-reconnect requests only balls missed after lastSeqRef
    socket.io.on("reconnect_attempt", () => {
      socket.io.opts.query = {
        matchId,
        since: String(lastSeqRef.current),
      };
    });

    return () => {
      setIsConnected(false);
      socket.disconnect();
    };
  }, [enabled, initialSince, matchId]);

  return { isConnected, socketError };
}
