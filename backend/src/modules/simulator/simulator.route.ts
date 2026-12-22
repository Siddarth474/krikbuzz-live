import { Router } from "express";
import { Role } from "../../../generated/prisma/enums.js";
import { authenticate } from "../../middlewares/authenticate.js";
import { authorizeRoles } from "../../middlewares/authorize.js";
import { simulatorControllers } from "./simulator.controller.js";

const simulatorRouter = Router();

simulatorRouter.get("/status", simulatorControllers.getStatus);
simulatorRouter.post(
  "/start",
  authenticate,
  authorizeRoles(Role.ADMIN),
  simulatorControllers.start,
);
simulatorRouter.post(
  "/pause",
  authenticate,
  authorizeRoles(Role.ADMIN),
  simulatorControllers.pause,
);
simulatorRouter.post(
  "/reset",
  authenticate,
  authorizeRoles(Role.ADMIN),
  simulatorControllers.reset,
);

export { simulatorRouter };
