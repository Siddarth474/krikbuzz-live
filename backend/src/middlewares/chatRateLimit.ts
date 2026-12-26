import { rateLimit, ipKeyGenerator } from "express-rate-limit";
import type { AuthenticatedRequest } from "./authenticate.js";

export const chatRateLimiter = rateLimit({
  windowMs: 10 * 1000, // 10 seconds
  limit: 5, // max 5 messages per window per user
  standardHeaders: "draft-8",
  legacyHeaders: false,
  keyGenerator: (req) => {
    const authReq = req as AuthenticatedRequest;
    if (authReq.user?.userId) {
      return `user:${authReq.user.userId}`;
    }
    return ipKeyGenerator(req.ip ?? "");
  },
  handler: (_req, res) => {
    res.status(429).json({
      message: "Too many messages. Limit is 5 messages per 10 seconds.",
    });
  },
});
