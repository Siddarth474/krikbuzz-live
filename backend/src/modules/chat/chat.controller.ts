import type { NextFunction, Request, Response } from "express";
import type { AuthenticatedRequest } from "../../middlewares/authenticate.js";
import { ApiError } from "../../utils/apiError.js";
import { matchIdParamSchema } from "../matches/matches.schema.js";
import { postChatSchema } from "./chat.schema.js";
import { chatServices } from "./chat.service.js";

export const chatControllers = {
  async postMessage(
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

      const parsedBody = postChatSchema.safeParse(req.body);
      if (!parsedBody.success) {
        return next(
          new ApiError(400, "Validation failed", parsedBody.error.issues),
        );
      }

      const data = await chatServices.postMessage(
        req.user.userId,
        parsedParams.data.id,
        parsedBody.data.text,
      );

      return res.status(201).json(data);
    } catch (error) {
      next(error);
    }
  },

  async getMessages(req: Request, res: Response, next: NextFunction) {
    try {
      const parsedParams = matchIdParamSchema.safeParse(req.params);
      if (!parsedParams.success) {
        return next(
          new ApiError(400, "Validation failed", parsedParams.error.issues),
        );
      }

      const data = await chatServices.getMessages(parsedParams.data.id);
      return res.status(200).json(data);
    } catch (error) {
      next(error);
    }
  },
};
