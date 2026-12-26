"use client";

import { Bot, MessageSquare, Radio, Trophy } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { ChatMessage } from "@/services/chat.service";
import type {
  PredictionOpenPayload,
  PredictionScoredPayload,
} from "@/services/predictions.service";
import { BallByBallFeed } from "./ball-by-ball-feed";
import { ChatPanel } from "./chat-panel";
import { PredictionsPanel } from "./predictions-panel";
import type { BallEvent } from "./types";

interface DashboardTabsProps {
  matchId: string | null;
  balls: BallEvent[];
  predictionWindow: PredictionOpenPayload | null;
  lastScored: PredictionScoredPayload | null;
  chatMessages: ChatMessage[];
  hasUnreadChat: boolean;
  onChatTabOpen: () => void;
  onChatTabChange: (isOpen: boolean) => void;
  onChatMessageReceived: (message: ChatMessage) => void;
}

const triggerClassName =
  "h-9 flex-none rounded-full border border-border/80 bg-card px-4 text-sm font-medium text-muted-foreground shadow-xs transition-all hover:text-foreground data-active:border-primary data-active:bg-primary data-active:text-primary-foreground data-active:hover:text-primary-foreground";

export function DashboardTabs({
  matchId,
  balls,
  predictionWindow,
  lastScored,
  chatMessages,
  hasUnreadChat,
  onChatTabOpen,
  onChatTabChange,
  onChatMessageReceived,
}: DashboardTabsProps) {
  return (
    <Tabs
      defaultValue="live-feed"
      onValueChange={(value) => {
        const isChat = value === "chat";
        onChatTabChange(isChat);
        if (isChat) onChatTabOpen();
      }}
      className="gap-4"
    >
      <div className="no-scrollbar -mx-4 overflow-x-auto overflow-y-hidden px-4 py-0.5 sm:mx-0 sm:px-0">
        <TabsList className="h-auto w-max gap-2 bg-transparent p-0">
          <TabsTrigger value="live-feed" className={triggerClassName}>
            <Radio className="size-4" aria-hidden="true" />
            Live Feed
          </TabsTrigger>
          <TabsTrigger value="predictions" className={triggerClassName}>
            <Trophy className="size-4" aria-hidden="true" />
            Predictions
            {predictionWindow && (
              <span
                aria-label="Prediction window open"
                className="size-2 animate-pulse rounded-full bg-live"
              />
            )}
          </TabsTrigger>
          <TabsTrigger value="chat" className={triggerClassName}>
            <MessageSquare className="size-4" aria-hidden="true" />
            Chat
            {hasUnreadChat && (
              <span
                aria-label="New chat messages"
                className="size-2 rounded-full bg-primary"
              />
            )}
          </TabsTrigger>
          <TabsTrigger value="ask-ai" className={triggerClassName}>
            <Bot className="size-4" aria-hidden="true" />
            Ask the Match
          </TabsTrigger>
        </TabsList>
      </div>

      <TabsContent value="live-feed">
        <BallByBallFeed balls={balls} />
      </TabsContent>

      <TabsContent value="predictions">
        <PredictionsPanel
          key={
            predictionWindow
              ? `${predictionWindow.matchId}-${predictionWindow.cycle}-${predictionWindow.overNumber}`
              : "locked"
          }
          matchId={matchId}
          predictionWindow={predictionWindow}
          lastScored={lastScored}
        />
      </TabsContent>

      <TabsContent value="chat">
        <ChatPanel
          matchId={matchId}
          messages={chatMessages}
          onMessageReceived={onChatMessageReceived}
        />
      </TabsContent>

      <TabsContent value="ask-ai">
        <TabPlaceholder
          title="Ask the Match"
          description="Ask questions about scores, wickets, and player stats."
        />
      </TabsContent>
    </Tabs>
  );
}

function TabPlaceholder({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <Card className="border-border/80 bg-card shadow-sm">
      <CardContent className="py-12 text-center">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <p className="mt-1 text-xs text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  );
}
