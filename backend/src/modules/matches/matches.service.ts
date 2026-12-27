import { prisma } from "../../lib/prisma.js";
import type { Match } from "../../../generated/prisma/client.js";
import { ApiError } from "../../utils/apiError.js";

function formatMatchScore(match: Match) {
  const overs = `${Math.floor(match.legalBalls / 6)}.${match.legalBalls % 6}`;
  const runRate =
    match.legalBalls > 0
      ? Number(((match.totalRuns / match.legalBalls) * 6).toFixed(2))
      : 0;

  return {
    ...match,
    overs,
    runRate,
  };
}

export const matchesServices = {
  
  async getAllMatches() {
    const matches = await prisma.match.findMany({
      orderBy: { createdAt: "asc" },
    });

    return { matches: matches.map(formatMatchScore) };
  },

  async getBallsSince(matchId: string, since: number) {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      select: { id: true },
    });

    if (!match) {
      throw new ApiError(404, "Match not found");
    }

    const balls = await prisma.ball.findMany({
      where: {
        matchId,
        seq: { gt: since },
      },
      orderBy: { seq: "asc" },
      include: {
        commentary: {
          select: {
            content: true,
            status: true,
            generatedAt: true,
          },
        },
      },
    });

    return { balls };
  },
};
