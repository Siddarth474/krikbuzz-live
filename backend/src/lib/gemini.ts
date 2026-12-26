import { GoogleGenAI } from "@google/genai";
import { ApiError } from "../utils/apiError.js";

let client: GoogleGenAI | null = null;
const fallbackModel = "gemini-3.1-flash-lite";

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new ApiError(500, "GEMINI_API_KEY is not configured");
  }

  if (!client) {
    client = new GoogleGenAI({ apiKey });
  }

  return client;
}

export function getGeminiModel(): string {
  const model = process.env.GEMINI_MODEL?.trim() || fallbackModel?.trim();
  if (!model) {
    throw new ApiError(500, "GEMINI_MODEL is not configured");
  }
  return model;
}
