import type { Ball, Match } from "../../../generated/prisma/client.js";

export interface BatterStats {
  name: string;
  runs: number;
  ballsFaced: number;
  fours: number;
  sixes: number;
  strikeRate: number;
  isOut: boolean;
}

export interface BowlerStats {
  name: string;
  wickets: number;
  runsConceded: number;
  legalBalls: number;
  overs: string;
  economy: number;
}

export interface OverSummary {
  overNumber: number;
  displayOver: number;
  runs: number;
  wickets: number;
  legalBalls: number;
}

export interface WicketEvent {
  over: string;
  batter: string;
  bowler: string;
}

export interface CompactBall {
  over: string;
  batter: string;
  bowler: string;
  batterRuns: number;
  extras: number;
  totalRuns: number;
  wicket: boolean;
  legal: boolean;
}

export function buildMatchFacts(match: Match, balls: Ball[]) {
  const batterMap = new Map<string, Omit<BatterStats, "strikeRate">>();
  const bowlerMap = new Map<string, Omit<BowlerStats, "overs" | "economy">>();
  const overMap = new Map<number, OverSummary>();
  const fallOfWickets: WicketEvent[] = [];

  let totalExtras = 0;
  let illegalDeliveries = 0;
  let dotBalls = 0;
  let singles = 0;
  let fours = 0;
  let sixes = 0;

  for (const ball of balls) {
    const overLabel = `${ball.overNumber}.${ball.ballNumber}`;
    totalExtras += ball.extras;
    if (!ball.isLegal) illegalDeliveries += 1;
    if (ball.isLegal && ball.totalRuns === 0) dotBalls += 1;
    if (ball.isLegal && ball.batterRuns === 1) singles += 1;
    if (ball.batterRuns === 4) fours += 1;
    if (ball.batterRuns === 6) sixes += 1;

    // Batter aggregation
    const batter = batterMap.get(ball.batterName) ?? {
      name: ball.batterName,
      runs: 0,
      ballsFaced: 0,
      fours: 0,
      sixes: 0,
      isOut: false,
    };
    batter.runs += ball.batterRuns;
    if (ball.isLegal) batter.ballsFaced += 1;
    if (ball.batterRuns === 4) batter.fours += 1;
    if (ball.batterRuns === 6) batter.sixes += 1;
    if (ball.isWicket) batter.isOut = true;
    batterMap.set(ball.batterName, batter);

    // Bowler aggregation
    const bowler = bowlerMap.get(ball.bowlerName) ?? {
      name: ball.bowlerName,
      wickets: 0,
      runsConceded: 0,
      legalBalls: 0,
    };
    bowler.runsConceded += ball.totalRuns;
    if (ball.isLegal) bowler.legalBalls += 1;
    if (ball.isWicket) bowler.wickets += 1;
    bowlerMap.set(ball.bowlerName, bowler);

    // Over summary aggregation
    const over = overMap.get(ball.overNumber) ?? {
      overNumber: ball.overNumber,
      displayOver: ball.overNumber + 1,
      runs: 0,
      wickets: 0,
      legalBalls: 0,
    };
    over.runs += ball.totalRuns;
    if (ball.isWicket) over.wickets += 1;
    if (ball.isLegal) over.legalBalls += 1;
    overMap.set(ball.overNumber, over);

    if (ball.isWicket) {
      fallOfWickets.push({
        over: overLabel,
        batter: ball.batterName,
        bowler: ball.bowlerName,
      });
    }
  }

  const batters: BatterStats[] = Array.from(batterMap.values())
    .map((b) => ({
      ...b,
      strikeRate:
        b.ballsFaced > 0
          ? Number(((b.runs / b.ballsFaced) * 100).toFixed(2))
          : 0,
    }))
    .sort((a, b) => b.runs - a.runs || a.ballsFaced - b.ballsFaced);

  const bowlers: BowlerStats[] = Array.from(bowlerMap.values())
    .map((b) => ({
      ...b,
      overs: `${Math.floor(b.legalBalls / 6)}.${b.legalBalls % 6}`,
      economy:
        b.legalBalls > 0
          ? Number(((b.runsConceded / b.legalBalls) * 6).toFixed(2))
          : 0,
    }))
    .sort((a, b) => b.wickets - a.wickets || a.economy - b.economy);

  const overSummaries = Array.from(overMap.values()).sort(
    (a, b) => a.overNumber - b.overNumber,
  );

  const compactBalls: CompactBall[] = balls.map((ball) => ({
    over: `${ball.overNumber}.${ball.ballNumber}`,
    batter: ball.batterName,
    bowler: ball.bowlerName,
    batterRuns: ball.batterRuns,
    extras: ball.extras,
    totalRuns: ball.totalRuns,
    wicket: ball.isWicket,
    legal: ball.isLegal,
  }));

  const overs = `${Math.floor(match.legalBalls / 6)}.${match.legalBalls % 6}`;
  const runRate =
    match.legalBalls > 0
      ? Number(((match.totalRuns / match.legalBalls) * 6).toFixed(2))
      : 0;

  return {
    scoreboard: {
      matchId: match.id,
      teamA: match.teamA,
      teamB: match.teamB,
      status: match.status,
      cycle: match.currentCycle,
      totalRuns: match.totalRuns,
      wickets: match.wickets,
      legalBalls: match.legalBalls,
      overs,
      runRate,
      totalExtras,
      illegalDeliveries,
      dotBalls,
      singles,
      fours,
      sixes,
    },
    batters,
    bowlers,
    fallOfWickets,
    overSummaries,
    balls: compactBalls,
  };
}
