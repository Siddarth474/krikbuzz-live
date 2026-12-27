import { rateLimit } from "express-rate-limit";

export const askRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  limit: 5, // max 5 questions per minute per IP
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      message: "Too many questions. Limit is 5 questions per minute.",
    });
  },
});
