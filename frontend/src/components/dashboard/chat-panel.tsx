"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import axios from "axios";
import { Loader2, MessageSquare, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { getApiErrorMessage } from "@/services/auth.service";
import { chatService, type ChatMessage } from "@/services/chat.service";
import { formatBallTime, getTeamInitials } from "./types";

interface ChatPanelProps {
  matchId: string | null;
  messages: ChatMessage[];
  onMessageReceived: (message: ChatMessage) => void;
}

const MAX_LENGTH = 500;

export function ChatPanel({
  matchId,
  messages,
  onMessageReceived,
}: ChatPanelProps) {
  const [text, setText] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [requiresAuth, setRequiresAuth] = useState(false);

  const listEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length]);

  async function sendCurrentMessage() {
    const trimmed = text.trim();
    if (!matchId || !trimmed || isSending) return;

    setError(null);
    setRequiresAuth(false);
    setIsSending(true);

    try {
      const { message } = await chatService.postMessage(matchId, trimmed);
      setText("");
      onMessageReceived(message);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        setRequiresAuth(true);
      }
      setError(getApiErrorMessage(err));
    } finally {
      setIsSending(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendCurrentMessage();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendCurrentMessage();
    }
  }

  return (
    <Card className="border-border/80 bg-card shadow-sm [--card-spacing:--spacing(4)] sm:[--card-spacing:--spacing(5)]">
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-1">
        <CardTitle className="flex items-center gap-2 text-base font-semibold tracking-tight">
          <MessageSquare className="size-4 text-primary" aria-hidden="true" />
          Fan Chat
        </CardTitle>
        <span className="text-xs font-medium text-muted-foreground tabular-nums">
          {messages.length} {messages.length === 1 ? "message" : "messages"}
        </span>
      </CardHeader>

      <CardContent className="flex flex-col gap-3">
        <div
          aria-label="Match chat messages"
          aria-live="polite"
          className="flex max-h-[380px] min-h-[220px] flex-col gap-2.5 overflow-y-auto overscroll-contain rounded-xl border border-border/70 bg-surface/60 p-3 sm:p-4"
        >
          {messages.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center py-10 text-center">
              <span className="mb-2.5 flex size-9 items-center justify-center rounded-full bg-card text-muted-foreground ring-1 ring-border/70">
                <MessageSquare className="size-4" aria-hidden="true" />
              </span>
              <p className="text-sm font-medium text-foreground">
                No messages yet
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Share your thoughts on the match.
              </p>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className="flex items-start gap-2.5 rounded-xl bg-card px-3 py-2.5 ring-1 ring-border/60"
              >
                <span
                  aria-hidden="true"
                  className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-[11px] font-semibold text-accent-foreground"
                >
                  {getTeamInitials(msg.userName)}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-xs font-semibold text-foreground">
                      {msg.userName}
                    </span>
                    <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
                      {formatBallTime(msg.createdAt)}
                    </span>
                  </div>
                  <p className="mt-0.5 break-words text-sm leading-relaxed text-foreground/90 whitespace-pre-wrap">
                    {msg.text}
                  </p>
                </div>
              </div>
            ))
          )}
          <div ref={listEndRef} />
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-2">
          {error && (
            <p
              role="alert"
              className="rounded-lg border border-destructive/25 bg-destructive/10 px-3 py-2 text-xs text-destructive"
            >
              {requiresAuth ? "Please login to send a message." : error}
              {requiresAuth && (
                <>
                  {" "}
                  <Link
                    href="/login"
                    className="font-semibold underline underline-offset-2"
                  >
                    Sign in
                  </Link>
                </>
              )}
            </p>
          )}

          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <Textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Write a message..."
              maxLength={MAX_LENGTH}
              rows={2}
              disabled={!matchId || isSending}
              aria-label="Chat message"
              className="min-h-14 flex-1 resize-none bg-background text-sm"
            />

            <Button
              type="submit"
              disabled={!matchId || !text.trim() || isSending}
              className="h-10 w-full shrink-0 gap-1.5 sm:w-auto sm:px-4"
            >
              {isSending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="size-4" aria-hidden="true" />
              )}
              Send
            </Button>
          </div>

          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span className="hidden sm:inline">
              Enter to send &bull; Shift+Enter for new line
            </span>
            <span className="ml-auto tabular-nums">
              {text.length}/{MAX_LENGTH}
            </span>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
