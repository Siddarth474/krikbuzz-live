import type { NextFunction, Request, Response } from "express";
import type { AuthenticatedRequest } from "../../middlewares/authenticate.js";
import { ApiError } from "../../utils/apiError.js";
import { matchIdParamSchema } from "../matches/matches.schema.js";
import { createPredictionSchema } from "./predictions.schema.js";
import { predictionsServices } from "./predictions.service.js";

export const predictionsControllers = {
  async createPrediction(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) {
    try {
      if (!req.user) {
        return next(new ApiError(401, "Authentication required"));
      }

      const parsedParams = matchIdParamSchema.safeParse(req.params);
      if (!parsedParams.success) {
        return next(
          new ApiError(400, "Validation failed", parsedParams.error.issues),
        );
      }

      const parsedBody = createPredictionSchema.safeParse(req.body);
      if (!parsedBody.success) {
        return next(
          new ApiError(400, "Validation failed", parsedBody.error.issues),
        );
      }

      const data = await predictionsServices.submitPrediction(
        req.user.userId,
        parsedParams.data.id,
        parsedBody.data,
      );

      return res.status(201).json(data);
    } catch (error) {
      next(error);
    }
  },

  async getMyPredictions(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) {
    try {
      if (!req.user) {
        return next(new ApiError(401, "Authentication required"));
      }

      const parsedParams = matchIdParamSchema.safeParse(req.params);
      if (!parsedParams.success) {
        return next(
          new ApiError(400, "Validation failed", parsedParams.error.issues),
        );
      }

      const data = await predictionsServices.getMyPredictions(
        req.user.userId,
        parsedParams.data.id,
      );

      return res.status(200).json(data);
    } catch (error) {
      next(error);
    }
  },

  async getLeaderboard(req: Request, res: Response, next: NextFunction) {
    try {
      const parsedParams = matchIdParamSchema.safeParse(req.params);
      if (!parsedParams.success) {
        return next(
          new ApiError(400, "Validation failed", parsedParams.error.issues),
        );
      }

      const data = await predictionsServices.getLeaderboard(
        parsedParams.data.id,
      );

      return res.status(200).json(data);
    } catch (error) {
      next(error);
    }
  },
};
