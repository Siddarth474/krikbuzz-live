import { Router } from "express";
import { matchesControllers } from "./matches.controller.js";

const matchesRouter = Router();

matchesRouter.get("/", matchesControllers.getMatches);
matchesRouter.get("/:id/balls", matchesControllers.getMatchBalls);

export { matchesRouter };
