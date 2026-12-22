import { z } from "zod";

export const matchIdParamSchema = z.object({
  id: z.string().trim().min(1, "Match ID is required"),
});

export const getBallsQuerySchema = z.object({
  since: z.coerce
    .number()
    .int("since must be an integer")
    .min(0, "since must be 0 or greater")
    .default(0),
});
