/*
  Warnings:

  - Added the required column `cycle` to the `Ball` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "Ball_matchId_overNumber_idx";

-- AlterTable
ALTER TABLE "Ball" ADD COLUMN     "cycle" INTEGER NOT NULL;

-- AlterTable
ALTER TABLE "Match" ADD COLUMN     "currentCycle" INTEGER NOT NULL DEFAULT 1;

-- CreateIndex
CREATE INDEX "Ball_matchId_cycle_overNumber_idx" ON "Ball"("matchId", "cycle", "overNumber");
