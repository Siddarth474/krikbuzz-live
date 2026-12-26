import { getGeminiClient, getGeminiModel } from "../../lib/gemini.js";
import { prisma } from "../../lib/prisma.js";
import { ApiError } from "../../utils/apiError.js";
import { buildMatchFacts } from "./matchFacts.js";

const ASK_TIMEOUT_MS = 8000;

const ASK_SYSTEM_INSTRUCTION = `
You are "Ask the Match", a factual live cricket assistant for Krikbuzz Live.
You will receive a MATCH_DATA JSON object built directly from the database for the current cycle of the match.

Strict rules:
1. Answer ONLY using the facts and balls present in MATCH_DATA.
2. NEVER invent, guess, extrapolate, or use outside cricket knowledge (no career stats, ages, stadium/venue, toss, weather, umpires, historical records, or future predictions).
3. Prefer the pre-computed summaries (scoreboard, batters, bowlers, fallOfWickets, overSummaries) when applicable; use the "balls" array for specific delivery/matchup questions.
4. If the question cannot be answered strictly from MATCH_DATA, clearly refuse by stating that this information isn't available in the stored match data.
5. Keep your answer concise (1 to 3 sentences) and cite exact numbers from MATCH_DATA.
`.trim();

async function askGeminiWithTimeout(
  facts: ReturnType<typeof buildMatchFacts>,
  question: string,
): Promise<string> {
  const ai = getGeminiClient();
  const model = getGeminiModel();

  const prompt = `MATCH_DATA:\n${JSON.stringify(facts)}\n\nQUESTION:\n${question}`;

  const timeoutPromise = new Promise<never>((_, reject) => {
    setTimeout(() => reject(new Error("Gemini request timed out")), ASK_TIMEOUT_MS);
  });

  const response = await Promise.race([
    ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction: ASK_SYSTEM_INSTRUCTION,
      },
    }),
    timeoutPromise,
  ]);

  const text = response.text?.trim();
  if (!text) {
    throw new Error("Gemini returned an empty answer");
  }

  return text;
}

export const aiServices = {
  async askMatch(
    matchId: string,
    question: string,
  ): Promise<{ answer: string }> {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
    });

    if (!match) {
      throw new ApiError(404, "Match not found");
    }

    const balls = await prisma.ball.findMany({
      where: {
        matchId,
        cycle: match.currentCycle,
      },
      orderBy: { seq: "asc" },
    });

    if (balls.length === 0) {
      return {
        answer:
          "No deliveries have been bowled yet, so there are no match stats available to answer that.",
      };
    }

    const facts = buildMatchFacts(match, balls);

    try {
      const answer = await askGeminiWithTimeout(facts, question);
      return { answer };
    } catch (error) {
      console.error(
        "[AskTheMatch] Gemini failed:",
        error instanceof Error ? error.message : error,
      );
      throw new ApiError(
        503,
        "Ask the Match is temporarily unavailable. Please try again shortly.",
      );
    }
  },
};
