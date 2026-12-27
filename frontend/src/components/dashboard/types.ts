export type MatchStatus = "UPCOMING" | "LIVE" | "PAUSED" | "COMPLETED";
export type PredictionStatus = "LOCKED" | "OPEN" | "COMPLETED";

export interface MatchSummary {
  id: string;
  teamA: string;
  teamB: string;
  status: MatchStatus;
  currentSeq: number;
  currentCycle: number;
  cycleStartSeq: number;
  totalRuns: number;
  wickets: number;
  legalBalls: number;
  predictionStatus?: PredictionStatus;
  predictionLocksAt?: string | null;
  overs: string;
  runRate: number;
}

export type CommentaryStatus = "PENDING" | "GENERATED" | "FAILED";

export interface BallCommentary {
  content: string | null;
  status: CommentaryStatus;
  generatedAt: string | null;
}

export interface BallCommentaryPayload {
  ballId: string;
  matchId: string;
  seq: number;
  content: string | null;
  status: "GENERATED" | "FAILED";
  generatedAt: string | null;
}

export interface BallEvent {
  id: string;
  matchId: string;
  seq: number;
  cycle: number;
  overNumber: number;
  ballNumber: number;
  batterName: string;
  bowlerName: string;
  batterRuns: number;
  extras: number;
  totalRuns: number;
  isWicket: boolean;
  isLegal: boolean;
  createdAt: string;
  commentary?: BallCommentary | null;
}

export function getTeamCode(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "TM";
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  return words
    .slice(0, 3)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

export function getTeamInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "T";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return words
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

export function getBallLabel(ball: BallEvent): string {
  if (ball.isWicket) return "W";
  if (!ball.isLegal) return ball.batterRuns > 0 ? "NB" : "WD";
  return String(ball.totalRuns);
}

export function getBallDescription(ball: BallEvent): string {
  if (ball.isWicket) {
    return `Wicket! ${ball.batterName} dismissed off ${ball.bowlerName}.`;
  }
  if (!ball.isLegal) {
    return ball.batterRuns > 0
      ? `No-ball! ${ball.totalRuns} runs added.`
      : `Wide ball. ${ball.extras} extra.`;
  }
  if (ball.batterRuns === 6) return `SIX! What a hit by ${ball.batterName}!`;
  if (ball.batterRuns === 4) return `FOUR! Beautiful shot by ${ball.batterName}.`;
  if (ball.totalRuns === 0) return "Dot ball.";
  if (ball.totalRuns === 1) return "Single.";
  return `${ball.totalRuns} runs.`;
}

export function getBallToneClass(ball: BallEvent): string {
  if (ball.isWicket) return "bg-live text-live-foreground";
  if (ball.batterRuns === 6) return "bg-primary text-primary-foreground";
  if (ball.batterRuns === 4) return "bg-accent text-accent-foreground ring-1 ring-primary/30";
  if (!ball.isLegal) return "bg-secondary text-secondary-foreground";
  if (ball.totalRuns === 0) return "bg-muted text-muted-foreground";
  return "bg-secondary text-foreground";
}

export function formatBallTime(createdAt: string): string {
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function applyBallToMatch(
  prev: MatchSummary,
  ball: BallEvent
): MatchSummary {
  // Replay ball already counted in the REST snapshot — skip scoreboard math
  if (ball.seq <= prev.currentSeq) return prev;

  const isNewCycle = ball.cycle > prev.currentCycle;
  const baseRuns = isNewCycle ? 0 : prev.totalRuns;
  const baseWickets = isNewCycle ? 0 : prev.wickets;
  const baseLegalBalls = isNewCycle ? 0 : prev.legalBalls;

  const totalRuns = baseRuns + ball.totalRuns;
  const wickets = baseWickets + (ball.isWicket ? 1 : 0);
  const legalBalls = baseLegalBalls + (ball.isLegal ? 1 : 0);

  return {
    ...prev,
    currentSeq: ball.seq,
    currentCycle: ball.cycle,
    cycleStartSeq: isNewCycle ? ball.seq - 1 : prev.cycleStartSeq,
    totalRuns,
    wickets,
    legalBalls,
    overs: `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`,
    runRate:
      legalBalls > 0 ? Number(((totalRuns / legalBalls) * 6).toFixed(2)) : 0,
  };
}
