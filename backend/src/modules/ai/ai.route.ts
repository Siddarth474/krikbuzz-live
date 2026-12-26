import { Router } from "express";
import { askRateLimiter } from "../../middlewares/askRateLimit.js";
import { aiControllers } from "./ai.controller.js";

const aiRouter = Router();

aiRouter.post("/:id/ask", askRateLimiter, aiControllers.askMatch);

export { aiRouter };
