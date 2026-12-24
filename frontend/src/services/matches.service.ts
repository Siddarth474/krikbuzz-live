import { api } from "@/lib/api";
import type { BallEvent, MatchSummary } from "@/components/dashboard/types";

export interface MatchesResponse {
  matches: MatchSummary[];
}

export interface BallsResponse {
  balls: BallEvent[];
}

export const matchesService = {
  async getMatches(): Promise<MatchesResponse> {
    const { data } = await api.get<MatchesResponse>("/api/matches");
    return data;
  },

  async getMatchBalls(matchId: string, since = 0): Promise<BallsResponse> {
    const { data } = await api.get<BallsResponse>(
      `/api/matches/${encodeURIComponent(matchId)}/balls`,
      { params: { since } }
    );
    return data;
  },
};
