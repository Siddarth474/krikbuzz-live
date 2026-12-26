import { z } from "zod";

export const postChatSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Message cannot be empty")
    .max(500, "Message must be 500 characters or fewer"),
});

export type PostChatInput = z.infer<typeof postChatSchema>;

export const moderationResultSchema = z.object({
  allowed: z.boolean(),
  reason: z.string().nullable().default(null),
});

export type ModerationResult = z.infer<typeof moderationResultSchema>;
