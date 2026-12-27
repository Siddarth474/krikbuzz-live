import { z } from "zod";
import type { CommentaryJobData } from "../../lib/bullmq.js";
import { getGeminiClient, getGeminiModel } from "../../lib/gemini.js";
import { prisma } from "../../lib/prisma.js";
import { ApiError } from "../../utils/apiError.js";
import { batchCommentaryResponseSchema } from "./ai.schema.js";
import { buildMatchFacts } from "./matchFacts.js";
import {
  ASK_SYSTEM_INSTRUCTION,
  COMMENTARY_SYSTEM_INSTRUCTION,
} from "./prompt.js";

const ASK_TIMEOUT_MS = 8000;
const COMMENTARY_TIMEOUT_MS = 8000;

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

  async generateBallCommentariesBatch(
    balls: CommentaryJobData[],
  ): Promise<Map<string, string>> {
    const ai = getGeminiClient();
    const model = getGeminiModel();

    const payload = balls.map((ball) => ({
      ballId: ball.ballId,
      over: `${ball.overNumber}.${ball.ballNumber}`,
      batter: ball.batterName,
      bowler: ball.bowlerName,
      batterRuns: ball.batterRuns,
      extras: ball.extras,
      totalRuns: ball.totalRuns,
      isWicket: ball.isWicket,
      isLegal: ball.isLegal,
    }));

    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(
        () => reject(new Error("Gemini commentary batch timed out")),
        COMMENTARY_TIMEOUT_MS,
      );
    });

    const response = await Promise.race([
      ai.models.generateContent({
        model,
        contents: JSON.stringify(payload),
        config: {
          systemInstruction: COMMENTARY_SYSTEM_INSTRUCTION,
          responseMimeType: "application/json",
          responseJsonSchema: z.toJSONSchema(batchCommentaryResponseSchema),
        },
      }),
      timeoutPromise,
    ]);

    const rawText = response.text;
    if (!rawText) {
      throw new Error("Gemini returned an empty commentary response");
    }

    const parsedJson: unknown = JSON.parse(rawText);
    const validated = batchCommentaryResponseSchema.safeParse(parsedJson);
    if (!validated.success) {
      throw new Error("Gemini commentary response failed Zod validation");
    }

    return new Map(
      validated.data.commentaries.map((entry) => [entry.ballId, entry.line]),
    );
  },
};
