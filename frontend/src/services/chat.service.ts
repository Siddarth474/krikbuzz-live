import { api } from "@/lib/api";

export interface ChatMessage {
  id: string;
  matchId: string;
  userId: string;
  userName: string;
  text: string;
  createdAt: string;
}

export const chatService = {
  async getMessages(matchId: string): Promise<{ messages: ChatMessage[] }> {
    const { data } = await api.get<{ messages: ChatMessage[] }>(
      `/api/matches/${encodeURIComponent(matchId)}/chat`
    );
    return data;
  },

  async postMessage(
    matchId: string,
    text: string
  ): Promise<{ message: ChatMessage }> {
    const { data } = await api.post<{ message: ChatMessage }>(
      `/api/matches/${encodeURIComponent(matchId)}/chat`,
      { text }
    );
    return data;
  },
};
