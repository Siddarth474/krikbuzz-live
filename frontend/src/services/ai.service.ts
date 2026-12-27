import { api } from "@/lib/api";

export interface AskMatchResponse {
  answer: string;
}

export const aiService = {
  async askMatch(
    matchId: string,
    question: string
  ): Promise<AskMatchResponse> {
    const { data } = await api.post<AskMatchResponse>(
      `/api/matches/${encodeURIComponent(matchId)}/ask`,
      { question }
    );
    return data;
  },
};
