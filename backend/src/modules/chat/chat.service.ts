import { Type } from "@google/genai";
import { getGeminiClient, getGeminiModel } from "../../lib/gemini.js";
import { prisma } from "../../lib/prisma.js";
import {
  broadcastChatMessage,
  type ChatMessagePayload,
} from "../../lib/socket.js";
import { ApiError } from "../../utils/apiError.js";
import {
  moderationResultSchema,
  type ModerationResult,
} from "./chat.schema.js";

const DEFAULT_CHAT_LIMIT = 30;
const MODERATION_TIMEOUT_MS = 5000;

const MODERATION_SYSTEM_INSTRUCTION = `
You are a strict real-time chat moderator for a live cricket match app called Krikbuzz Live.
Evaluate the user's message and decide if it should be allowed or blocked.

Block messages containing:
- Abusive language, profanity, or slurs (in English, Hindi, or Hinglish)
- Hate speech, discrimination, or harassment
- Threats or violent language
- Explicit sexual content or obvious spam/scam links

Allow normal cricket banter, cheering, criticism of shots/bowling, and friendly jokes.
Respond ONLY with JSON matching the schema: { "allowed": boolean, "reason": string | null }.
When allowed is false, give a short, polite reason (under 12 words).
`.trim();

const BLOCKED_KEYWORDS = [
  "fuck",
  "shit",
  "bitch",
  "asshole",
  "bastard",
  "idiot",
  "moron",
  "retard",
  "kill yourself",
  "kys",
  "rape",
  "madarchod",
  "behenchod",
  "bhenchod",
  "bhosdike",
  "chutiya",
  "harami",
  "kamina",
  "randi",
  "gaandu",
  "gandu",
  "lodu",
  "saala",
];

function keywordFallbackModerate(text: string): ModerationResult {
  const normalized = text.toLowerCase();
  const matched = BLOCKED_KEYWORDS.find((word) => {
    const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`\\b${escaped}\\b`, "i").test(normalized);
  });

  if (matched) {
    return {
      allowed: false,
      reason: "Message blocked for inappropriate language",
    };
  }

  return { allowed: true, reason: null };
}

async function moderateWithTimeout(text: string): Promise<ModerationResult> {
  const ai = getGeminiClient();
  const model = getGeminiModel();

  const timeoutPromise = new Promise<never>((_, reject) => {
    setTimeout(() => reject(new Error("Gemini moderation timed out")), MODERATION_TIMEOUT_MS);
  });

  const response = await Promise.race([
    ai.models.generateContent({
      model,
      contents: text,
      config: {
        systemInstruction: MODERATION_SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            allowed: { type: Type.BOOLEAN },
            reason: { type: Type.STRING, nullable: true },
          },
          required: ["allowed"],
        },
      },
    }),
    timeoutPromise,
  ]);

  const rawText = response.text;
  if (!rawText) {
    throw new Error("Gemini returned an empty response");
  }

  const parsedJson: unknown = JSON.parse(rawText);
  const validated = moderationResultSchema.safeParse(parsedJson);

  if (!validated.success) {
    throw new Error("Gemini moderation response failed Zod validation");
  }

  return validated.data;
}

export async function moderateMessage(text: string): Promise<ModerationResult> {
  try {
    return await moderateWithTimeout(text);
  } catch (error) {
    console.warn(
      "[ChatModeration] Gemini unavailable, using keyword fallback:",
      error instanceof Error ? error.message : error,
    );
    return keywordFallbackModerate(text);
  }
}

export const chatServices = {
  async postMessage(
    userId: string,
    matchId: string,
    text: string,
  ): Promise<{ message: ChatMessagePayload }> {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      select: { id: true },
    });

    if (!match) {
      throw new ApiError(404, "Match not found");
    }

    const moderation = await moderateMessage(text);
    if (!moderation.allowed) {
      throw new ApiError(
        422,
        moderation.reason || "Message blocked by moderation",
      );
    }

    const saved = await prisma.chatMessage.create({
      data: {
        userId,
        matchId,
        message: text,
      },
      include: {
        user: {
          select: { name: true },
        },
      },
    });

    const payload: ChatMessagePayload = {
      id: saved.id,
      matchId: saved.matchId,
      userId: saved.userId,
      userName: saved.user.name,
      text: saved.message,
      createdAt: saved.createdAt.toISOString(),
    };

    broadcastChatMessage(payload);

    return { message: payload };
  },

  async getMessages(
    matchId: string,
    limit = DEFAULT_CHAT_LIMIT,
  ): Promise<{ messages: ChatMessagePayload[] }> {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      select: { id: true },
    });

    if (!match) {
      throw new ApiError(404, "Match not found");
    }

    const rows = await prisma.chatMessage.findMany({
      where: { matchId },
      orderBy: { createdAt: "desc" },
      take: limit,
      include: {
        user: {
          select: { name: true },
        },
      },
    });

    const messages: ChatMessagePayload[] = rows.reverse().map((row) => ({
      id: row.id,
      matchId: row.matchId,
      userId: row.userId,
      userName: row.user.name,
      text: row.message,
      createdAt: row.createdAt.toISOString(),
    }));

    return { messages };
  },
};
