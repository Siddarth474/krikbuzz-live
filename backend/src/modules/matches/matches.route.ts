import { Router } from "express";
import { aiRouter } from "../ai/ai.route.js";
import { chatRouter } from "../chat/chat.route.js";
import { predictionsRouter } from "../predictions/predictions.route.js";
import { matchesControllers } from "./matches.controller.js";

const matchesRouter = Router();

matchesRouter.get("/", matchesControllers.getMatches);
matchesRouter.get("/:id/balls", matchesControllers.getMatchBalls);
matchesRouter.use("/", predictionsRouter);
matchesRouter.use("/", chatRouter);
matchesRouter.use("/", aiRouter);

export { matchesRouter };
