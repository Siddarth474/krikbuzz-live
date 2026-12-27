import { Router } from "express";
import { aiRouter } from "../ai/ai.route.js";
import { chatRouter } from "../chat/chat.route.js";
import { predictionsRouter } from "../predictions/predictions.route.js";
import { matchesControllers } from "./matches.controller.js";
import { simulatorRouter } from "../simulator/simulator.route.js";

const matchesRouter = Router();

matchesRouter.get("/", matchesControllers.getMatches);
matchesRouter.get("/:id/balls", matchesControllers.getMatchBalls);
matchesRouter.use("/:id/simulate", simulatorRouter);
matchesRouter.use("/", predictionsRouter);
matchesRouter.use("/", chatRouter);
matchesRouter.use("/", aiRouter);

export { matchesRouter };
