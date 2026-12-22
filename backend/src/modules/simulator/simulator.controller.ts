import type { NextFunction, Request, Response } from "express";
import { ApiResponse } from "../../utils/apiResponse.js";
import { ballSimulator } from "./ballSimulator.js";

export const simulatorControllers = {
  async getStatus(_req: Request, res: Response, next: NextFunction) {
    try {
      const status = await ballSimulator.getStatus();
      return res
        .status(200)
        .json(new ApiResponse(200, status, "Simulator status fetched"));
    } catch (error) {
      next(error);
    }
  },

  async start(_req: Request, res: Response, next: NextFunction) {
    try {
      const match = await ballSimulator.start();
      return res
        .status(200)
        .json(new ApiResponse(200, match, "Simulator started"));
    } catch (error) {
      next(error);
    }
  },

  async pause(_req: Request, res: Response, next: NextFunction) {
    try {
      const match = await ballSimulator.pause();
      return res
        .status(200)
        .json(new ApiResponse(200, match, "Simulator paused"));
    } catch (error) {
      next(error);
    }
  },

  async reset(req: Request, res: Response, next: NextFunction) {
    try {
      const resume = req.body?.resume !== false;
      const match = await ballSimulator.reset(resume);
      return res
        .status(200)
        .json(new ApiResponse(200, match, "Simulator reset to next cycle"));
    } catch (error) {
      next(error);
    }
  },
};
