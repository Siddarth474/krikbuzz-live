"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Bot, Loader2, Send, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { aiService } from "@/services/ai.service";
import { getApiErrorMessage } from "@/services/auth.service";

interface AskMatchPanelProps {
  matchId: string | null;
}

interface QAItem {
  id: string;
  question: string;
  answer: string | null;
  error: string | null;
}

const MAX_QUESTION_LENGTH = 300;

const SUGGESTED_QUESTIONS = [
  "Who is the top scorer?",
  "What is the current score and run rate?",
  "Who took the wickets so far?",
  "Which over had the most runs?",
];

export function AskMatchPanel({ matchId }: AskMatchPanelProps) {
  const [question, setQuestion] = useState("");
  const [items, setItems] = useState<QAItem[]>([]);
  const [isAsking, setIsAsking] = useState(false);

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const nextIdRef = useRef(1);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [items.length, isAsking]);

  async function submitQuestion(rawQuestion: string) {
    const trimmed = rawQuestion.trim();
    if (!matchId || trimmed.length < 2 || isAsking) return;

    const id = `qa-${nextIdRef.current++}`;
    setQuestion("");
    setIsAsking(true);
    setItems((prev) => [
      ...prev,
      { id, question: trimmed, answer: null, error: null },
    ]);

    try {
      const { answer } = await aiService.askMatch(matchId, trimmed);
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, answer } : item))
      );
    } catch (err) {
      const errorMessage = getApiErrorMessage(err);
      setItems((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, error: errorMessage } : item
        )
      );
    } finally {
      setIsAsking(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submitQuestion(question);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void submitQuestion(question);
    }
  }

  return (
    <Card className="border-border/80 bg-card shadow-sm [--card-spacing:--spacing(4)] sm:[--card-spacing:--spacing(5)]">
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-1">
        <CardTitle className="flex items-center gap-2 text-base font-semibold tracking-tight">
          <Bot className="size-4 text-primary" aria-hidden="true" />
          Ask the Match
        </CardTitle>
        <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-medium text-accent-foreground">
          <Sparkles className="size-3" aria-hidden="true" />
          Live Data AI
        </span>
      </CardHeader>

      <CardContent className="flex flex-col gap-3">
        {/* Conversation area */}
        <div
          aria-label="Ask the Match conversation"
          aria-live="polite"
          className="flex max-h-[380px] min-h-[220px] flex-col gap-3 overflow-y-auto overscroll-contain rounded-xl border border-border/70 bg-surface/60 p-3 sm:p-4"
        >
          {items.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center py-6 text-center">
              <span className="mb-2.5 flex size-9 items-center justify-center rounded-full bg-accent text-primary">
                <Bot className="size-4" aria-hidden="true" />
              </span>
              <p className="text-sm font-medium text-foreground">
                Ask anything about the live match
              </p>
              <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                Answers come strictly from stored match data — no guessed stats.
              </p>

              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {SUGGESTED_QUESTIONS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={!matchId || isAsking}
                    onClick={() => void submitQuestion(prompt)}
                    className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-accent disabled:opacity-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            items.map((item) => (
              <div key={item.id} className="flex flex-col gap-2">
                {/* User question */}
                <div className="ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-primary px-3.5 py-2 text-sm text-primary-foreground">
                  {item.question}
                </div>

                {/* AI answer / loading / error */}
                <div className="flex max-w-[90%] items-start gap-2">
                  <span
                    aria-hidden="true"
                    className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-primary"
                  >
                    <Bot className="size-3.5" />
                  </span>

                  {item.error ? (
                    <p
                      role="alert"
                      className="rounded-2xl rounded-tl-sm border border-destructive/25 bg-destructive/10 px-3.5 py-2 text-xs text-destructive"
                    >
                      {item.error}
                    </p>
                  ) : item.answer ? (
                    <div className="rounded-2xl rounded-tl-sm bg-card px-3.5 py-2 text-sm leading-relaxed text-foreground ring-1 ring-border/70">
                      {item.answer}
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-2 rounded-2xl rounded-tl-sm bg-card px-3.5 py-2 text-xs text-muted-foreground ring-1 ring-border/70">
                      <Loader2
                        className="size-3.5 animate-spin text-primary"
                        aria-hidden="true"
                      />
                      Checking match stats...
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
          <div ref={listEndRef} />
        </div>

        {/* Input form */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-2">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <Textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="e.g. Who is the top scorer so far?"
              maxLength={MAX_QUESTION_LENGTH}
              rows={2}
              disabled={!matchId || isAsking}
              aria-label="Ask a question about the match"
              className="min-h-14 flex-1 resize-none bg-background text-sm"
            />

            <Button
              type="submit"
              disabled={!matchId || question.trim().length < 2 || isAsking}
              className="h-10 w-full shrink-0 gap-1.5 sm:w-auto sm:px-4"
            >
              {isAsking ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="size-4" aria-hidden="true" />
              )}
              Ask
            </Button>
          </div>

          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span className="hidden sm:inline">
              Enter to ask &bull; Shift+Enter for new line
            </span>
            <span className="ml-auto tabular-nums">
              {question.length}/{MAX_QUESTION_LENGTH}
            </span>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
