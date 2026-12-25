-- CreateEnum
CREATE TYPE "PredictionStatus" AS ENUM ('LOCKED', 'OPEN', 'COMPLETED');

-- CreateEnum
CREATE TYPE "PredictionBucket" AS ENUM ('ZERO_TO_FIVE', 'SIX_TO_TEN', 'ELEVEN_PLUS');

-- AlterTable
ALTER TABLE "Match" ADD COLUMN     "currentInnings" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "predictionLocksAt" TIMESTAMP(3),
ADD COLUMN     "predictionStatus" "PredictionStatus" NOT NULL DEFAULT 'LOCKED';

-- CreateTable
CREATE TABLE "Prediction" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "matchId" TEXT NOT NULL,
    "cycle" INTEGER NOT NULL,
    "innings" INTEGER NOT NULL DEFAULT 1,
    "overNumber" INTEGER NOT NULL,
    "predictedBucket" "PredictionBucket" NOT NULL,
    "points" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Prediction_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Prediction_matchId_cycle_innings_overNumber_idx" ON "Prediction"("matchId", "cycle", "innings", "overNumber");

-- CreateIndex
CREATE UNIQUE INDEX "Prediction_userId_matchId_cycle_innings_overNumber_key" ON "Prediction"("userId", "matchId", "cycle", "innings", "overNumber");

-- AddForeignKey
ALTER TABLE "Prediction" ADD CONSTRAINT "Prediction_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "Match"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Prediction" ADD CONSTRAINT "Prediction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
