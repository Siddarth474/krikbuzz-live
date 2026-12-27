import { z } from "zod";

export const askMatchSchema = z.object({
  question: z
    .string()
    .trim()
    .min(2, "Question must be at least 2 characters")
    .max(300, "Question must be 300 characters or fewer"),
});

export type AskMatchInput = z.infer<typeof askMatchSchema>;

export const batchCommentaryResponseSchema = z.object({
  commentaries: z.array(
    z.object({
      ballId: z.string().min(1),
      line: z.string().trim().min(1),
    }),
  ),
});

export type BatchCommentaryResponse = z.infer<
  typeof batchCommentaryResponseSchema
>;
