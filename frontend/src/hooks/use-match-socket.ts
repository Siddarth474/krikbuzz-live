"use client";

import { useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import type { BallEvent } from "@/components/dashboard/types";

interface BallMessage extends BallEvent {
  type: "ball";
}

interface UseMatchSocketOptions {
  matchId: string | null;
  initialSince?: number;
  enabled?: boolean;
  onBall: (ball: BallEvent) => void;
}

export function useMatchSocket({
  matchId,
  initialSince = 0,
  enabled = true,
  onBall,
}: UseMatchSocketOptions) {
  const [isConnected, setIsConnected] = useState(false);
  const [socketError, setSocketError] = useState<string | null>(null);

  const lastSeqRef = useRef<number>(initialSince);
  const seenSeqRef = useRef<Set<number>>(new Set());
  const onBallRef = useRef(onBall);

  useEffect(() => {
    onBallRef.current = onBall;
  }, [onBall]);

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
