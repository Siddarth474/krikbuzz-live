import { Prisma } from "../../../generated/prisma/client.js";
import { PredictionStatus } from "../../../generated/prisma/enums.js";
import { prisma } from "../../lib/prisma.js";
import { ApiError } from "../../utils/apiError.js";
import {
  calculatePoints,
  fromPrismaBucket,
  runsToBucket,
  toPrismaBucket,
  type CreatePredictionInput,
} from "./predictions.schema.js";

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  name: string;
  points: number;
}

export const predictionsServices = {
  async submitPrediction(
    userId: string,
    matchId: string,
    input: CreatePredictionInput,
  ) {
    try {
      const prediction = await prisma.$transaction(async (tx) => {
        const match = await tx.match.findUnique({
          where: { id: matchId },
        });

        if (!match) {
          throw new ApiError(404, "Match not found");
        }

        const now = new Date();
        if (
          match.predictionStatus !== PredictionStatus.OPEN ||
          !match.predictionLocksAt ||
          match.predictionLocksAt <= now
        ) {
          throw new ApiError(409, "Predictions are currently locked");
        }

        const upcomingOver = Math.floor(match.legalBalls / 6);
        if (input.over !== upcomingOver) {
          throw new ApiError(
            409,
            `Predictions are only open for over ${upcomingOver}`,
          );
        }

        return tx.prediction.create({
          data: {
            userId,
            matchId,
            cycle: match.currentCycle,
            innings: input.innings,
            overNumber: input.over,
            predictedBucket: toPrismaBucket(input.bucket),
            points: null,
          },
        });
      });

      return {
        prediction: {
          ...prediction,
          bucket: fromPrismaBucket(prediction.predictedBucket),
        },
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new ApiError(409, "You have already predicted for this over");
      }
      throw error;
    }
  },

  async scoreOver(
    matchId: string,
    cycle: number,
    innings: number,
    overNumber: number,
  ) {
    const aggregate = await prisma.ball.aggregate({
      where: { matchId, cycle, overNumber },
      _sum: { totalRuns: true },
    });

    const actualRuns = aggregate._sum.totalRuns ?? 0;
    const actualBucket = runsToBucket(actualRuns);

    const pending = await prisma.prediction.findMany({
      where: {
        matchId,
        cycle,
        innings,
        overNumber,
        points: null,
      },
      select: {
        id: true,
        predictedBucket: true,
      },
    });

    if (pending.length > 0) {
      await prisma.$transaction(
        pending.map((item) =>
          prisma.prediction.update({
            where: { id: item.id },
            data: {
              points: calculatePoints(item.predictedBucket, actualBucket),
            },
          }),
        ),
      );
    }

    return {
      matchId,
      cycle,
      innings,
      overNumber,
      actualRuns,
      actualBucket: fromPrismaBucket(actualBucket),
      scoredCount: pending.length,
    };
  },

  async getLeaderboard(
    matchId: string,
    limit = 10,
  ): Promise<{ entries: LeaderboardEntry[] }> {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      select: { id: true },
    });

    if (!match) {
      throw new ApiError(404, "Match not found");
    }

    const grouped = await prisma.prediction.groupBy({
      by: ["userId"],
      where: {
        matchId,
        points: { not: null },
      },
      _sum: { points: true },
      orderBy: {
        _sum: { points: "desc" },
      },
      take: limit,
    });

    if (grouped.length === 0) {
      return { entries: [] };
    }

    const users = await prisma.user.findMany({
      where: {
        id: { in: grouped.map((row) => row.userId) },
      },
      select: {
        id: true,
        name: true,
      },
    });

    const nameById = new Map(users.map((user) => [user.id, user.name]));

    const entries: LeaderboardEntry[] = grouped.map((row, index) => ({
      rank: index + 1,
      userId: row.userId,
      name: nameById.get(row.userId) ?? "Unknown",
      points: row._sum.points ?? 0,
    }));

    return { entries };
  },

  async getMyPredictions(userId: string, matchId: string) {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      select: { id: true, currentCycle: true },
    });

    if (!match) {
      throw new ApiError(404, "Match not found");
    }

    const predictions = await prisma.prediction.findMany({
      where: {
        userId,
        matchId,
        cycle: match.currentCycle,
      },
      orderBy: { overNumber: "desc" },
    });

    return {
      predictions: predictions.map((item) => ({
        ...item,
        bucket: fromPrismaBucket(item.predictedBucket),
      })),
    };
  },
};
