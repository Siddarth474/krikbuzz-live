import type { NextFunction, Request, Response } from "express";
import { ApiError } from "../../utils/apiError.js";
import { matchIdParamSchema } from "../matches/matches.schema.js";
import { askMatchSchema } from "./ai.schema.js";
import { aiServices } from "./ai.service.js";

export const aiControllers = {
  async askMatch(req: Request, res: Response, next: NextFunction) {
    try {
      const parsedParams = matchIdParamSchema.safeParse(req.params);
      if (!parsedParams.success) {
        return next(
          new ApiError(400, "Validation failed", parsedParams.error.issues),
        );
      }

      const parsedBody = askMatchSchema.safeParse(req.body);
      if (!parsedBody.success) {
        return next(
          new ApiError(400, "Validation failed", parsedBody.error.issues),
        );
      }

      const data = await aiServices.askMatch(
        parsedParams.data.id,
        parsedBody.data.question,
      );

      return res.status(200).json(data);
    } catch (error) {
      next(error);
    }
  },
};
