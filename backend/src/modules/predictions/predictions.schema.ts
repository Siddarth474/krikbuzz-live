import { z } from "zod";
import { PredictionBucket } from "../../../generated/prisma/enums.js";

export const bucketInputSchema = z.enum(["0-5", "6-10", "11+"]);
export type BucketInput = z.infer<typeof bucketInputSchema>;

export const createPredictionSchema = z.object({
  innings: z.number().int().min(1).default(1),
  over: z.number().int().min(0, "over must be 0 or greater"),
  bucket: bucketInputSchema,
});

export type CreatePredictionInput = z.infer<typeof createPredictionSchema>;

const INPUT_TO_PRISMA: Record<BucketInput, PredictionBucket> = {
  "0-5": PredictionBucket.ZERO_TO_FIVE,
  "6-10": PredictionBucket.SIX_TO_TEN,
  "11+": PredictionBucket.ELEVEN_PLUS,
};

const PRISMA_TO_INPUT: Record<PredictionBucket, BucketInput> = {
  [PredictionBucket.ZERO_TO_FIVE]: "0-5",
  [PredictionBucket.SIX_TO_TEN]: "6-10",
  [PredictionBucket.ELEVEN_PLUS]: "11+",
};

const BUCKET_INDEX: Record<PredictionBucket, number> = {
  [PredictionBucket.ZERO_TO_FIVE]: 0,
  [PredictionBucket.SIX_TO_TEN]: 1,
  [PredictionBucket.ELEVEN_PLUS]: 2,
};

export function toPrismaBucket(bucket: BucketInput): PredictionBucket {
  return INPUT_TO_PRISMA[bucket];
}

export function fromPrismaBucket(bucket: PredictionBucket): BucketInput {
  return PRISMA_TO_INPUT[bucket];
}

export function runsToBucket(runs: number): PredictionBucket {
  if (runs <= 5) return PredictionBucket.ZERO_TO_FIVE;
  if (runs <= 10) return PredictionBucket.SIX_TO_TEN;
  return PredictionBucket.ELEVEN_PLUS;
}

export function calculatePoints(
  predicted: PredictionBucket,
  actual: PredictionBucket,
): number {
  const diff = Math.abs(BUCKET_INDEX[predicted] - BUCKET_INDEX[actual]);
  if (diff === 0) return 10;
  if (diff === 1) return 3;
  return 0;
}
