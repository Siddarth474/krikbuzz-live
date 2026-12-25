import { Router } from "express";
import { predictionsRouter } from "../predictions/predictions.route.js";
import { matchesControllers } from "./matches.controller.js";

const matchesRouter = Router();

matchesRouter.get("/", matchesControllers.getMatches);
matchesRouter.get("/:id/balls", matchesControllers.getMatchBalls);
matchesRouter.use("/", predictionsRouter); 

export { matchesRouter };
