import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate.js";
import { predictionsControllers } from "./predictions.controller.js";

const predictionsRouter = Router();

predictionsRouter.post(
  "/:id/predictions",
  authenticate,
  predictionsControllers.createPrediction,
);
predictionsRouter.get(
  "/:id/predictions/me",
  authenticate,
  predictionsControllers.getMyPredictions,
);
predictionsRouter.get(
  "/:id/leaderboard",
  predictionsControllers.getLeaderboard,
);

export { predictionsRouter };
