import type { NextFunction, Request, Response } from "express";
import { ApiError } from "../../utils/apiError.js";
import { getBallsQuerySchema, matchIdParamSchema } from "./matches.schema.js";
import { matchesServices } from "./matches.service.js";

export const matchesControllers = {
  async getMatches(_req: Request, res: Response, next: NextFunction) {
    try {
      const data = await matchesServices.getAllMatches();
      return res.status(200).json(data);
    } catch (error) {
      next(error);
    }
  },

  async getMatchBalls(req: Request, res: Response, next: NextFunction) {
    try {
      const parsedParams = matchIdParamSchema.safeParse(req.params);
      if (!parsedParams.success) {
        return next(
          new ApiError(400, "Validation failed", parsedParams.error.issues),
        );
      }

      const parsedQuery = getBallsQuerySchema.safeParse(req.query);
      if (!parsedQuery.success) {
        return next(
          new ApiError(400, "Validation failed", parsedQuery.error.issues),
        );
      }

      const data = await matchesServices.getBallsSince(
        parsedParams.data.id,
        parsedQuery.data.since,
      );
      
      return res.status(200).json(data);
    } catch (error) {
      next(error);
    }
  },
};
