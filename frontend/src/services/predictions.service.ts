import { api } from "@/lib/api";

export type BucketInput = "0-5" | "6-10" | "11+";

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  name: string;
  points: number;
}

export interface PredictionRecord {
  id: string;
  userId: string;
  matchId: string;
  cycle: number;
  innings: number;
  overNumber: number;
  bucket: BucketInput;
  points: number | null;
  createdAt: string;
}

export interface PredictionOpenPayload {
  matchId: string;
  cycle: number;
  innings: number;
  overNumber: number;
  locksAt: string;
}

export interface PredictionLockedPayload {
  matchId: string;
  cycle: number;
  innings: number;
  overNumber: number;
}

export interface PredictionScoredPayload {
  matchId: string;
  cycle: number;
  innings: number;
  overNumber: number;
  actualRuns: number;
  actualBucket: BucketInput;
  scoredCount: number;
}

export interface SubmitPredictionInput {
  innings: number;
  over: number;
  bucket: BucketInput;
}

export const predictionsService = {
  async submitPrediction(
    matchId: string,
    input: SubmitPredictionInput
  ): Promise<{ prediction: PredictionRecord }> {
    const { data } = await api.post<{ prediction: PredictionRecord }>(
      `/api/matches/${encodeURIComponent(matchId)}/predictions`,
      input
    );
    return data;
  },

  async getMyPredictions(
    matchId: string
  ): Promise<{ predictions: PredictionRecord[] }> {
    const { data } = await api.get<{ predictions: PredictionRecord[] }>(
      `/api/matches/${encodeURIComponent(matchId)}/predictions/me`
    );
    return data;
  },

  async getLeaderboard(
    matchId: string
  ): Promise<{ entries: LeaderboardEntry[] }> {
    const { data } = await api.get<{ entries: LeaderboardEntry[] }>(
      `/api/matches/${encodeURIComponent(matchId)}/leaderboard`
    );
    return data;
  },
};
