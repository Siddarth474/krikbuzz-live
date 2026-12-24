"use client";

import { Bot, MessageSquare, Radio, Trophy } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BallByBallFeed } from "./ball-by-ball-feed";
import type { BallEvent } from "./types";

interface DashboardTabsProps {
  balls: BallEvent[];
}

const triggerClassName =
  "h-9 flex-none rounded-full border border-border/80 bg-card px-4 text-sm font-medium text-muted-foreground shadow-xs transition-all hover:text-foreground data-active:border-primary data-active:bg-primary data-active:text-primary-foreground data-active:hover:text-primary-foreground";

export function DashboardTabs({ balls }: DashboardTabsProps) {
  return (
    <Tabs defaultValue="live-feed" className="gap-4">
      <div className="no-scrollbar -mx-4 overflow-x-auto overflow-y-hidden px-4 py-0.5 sm:mx-0 sm:px-0">
        <TabsList className="h-auto w-max gap-2 bg-transparent p-0">
          <TabsTrigger value="live-feed" className={triggerClassName}>
            <Radio className="size-4" aria-hidden="true" />
            Live Feed
          </TabsTrigger>
          <TabsTrigger value="predictions" className={triggerClassName}>
            <Trophy className="size-4" aria-hidden="true" />
            Predictions
          </TabsTrigger>
          <TabsTrigger value="chat" className={triggerClassName}>
            <MessageSquare className="size-4" aria-hidden="true" />
            Chat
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
        <TabPlaceholder
          title="Over Predictions"
          description="Upcoming-over run bucket predictions will be available here."
        />
      </TabsContent>

      <TabsContent value="chat">
        <TabPlaceholder
          title="Fan Chat"
          description="Real-time match chat with AI moderation is coming soon."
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
