import type { NextFunction, Request, Response } from "express";
import type { AuthenticatedRequest } from "../../middlewares/authenticate.js";
import { ApiError } from "../../utils/apiError.js";
import { ApiResponse } from "../../utils/apiResponse.js";
import { loginSchema, signupSchema } from "./auth.schema.js";
import { authServices } from "./auth.service.js";

const isProduction = process.env.NODE_ENV === "production";

const cookieOptions = {
  httpOnly: true,
  sameSite: (isProduction ? "none" : "lax") as "none" | "lax",
  secure: isProduction,
};

const setAuthCookies = (
  res: Response,
  accessToken: string,
  refreshToken: string,
) => {
  res.cookie("accessToken", accessToken, {
    ...cookieOptions,
    maxAge: 15 * 60 * 1000,
  });
  res.cookie("refreshToken", refreshToken, {
    ...cookieOptions,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
};

export const authControllers = {
  async signup(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = signupSchema.safeParse(req.body);
      if (!parsed.success) {
        return next(
          new ApiError(400, "Validation failed", parsed.error.issues),
        );
      }

      const { user, accessToken, refreshToken } = await authServices.signup(
        parsed.data,
      );

      setAuthCookies(res, accessToken, refreshToken);
      return res
        .status(201)
        .json(
          new ApiResponse(
            201,
            { user, accessToken },
            "User registered successfully",
          ),
        );
    } catch (error) {
      next(error);
    }
  },

  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) {
        return next(
          new ApiError(400, "Validation failed", parsed.error.issues),
        );
      }

      const { user, accessToken, refreshToken } = await authServices.login(
        parsed.data,
      );

      setAuthCookies(res, accessToken, refreshToken);
      return res
        .status(200)
        .json(new ApiResponse(200, { user, accessToken }, "Login successful"));
    } catch (error) {
      next(error);
    }
  },

  async refreshToken(req: Request, res: Response, next: NextFunction) {
    try {
      const token = req.cookies?.refreshToken || req.body?.refreshToken;
      if (!token) {
        return next(new ApiError(401, "Refresh token missing"));
      }

      const { user, accessToken, refreshToken } =
        await authServices.refreshToken(token);

      setAuthCookies(res, accessToken, refreshToken);
      return res
        .status(200)
        .json(
          new ApiResponse(200, { user, accessToken }, "Token refreshed"),
        );
    } catch (error) {
      next(error);
    }
  },

  async logout(req: Request, res: Response, next: NextFunction) {
    try {
      const token = req.cookies?.refreshToken || req.body?.refreshToken;
      await authServices.logout(token);

      res.clearCookie("accessToken", cookieOptions);
      res.clearCookie("refreshToken", cookieOptions);

      return res
        .status(200)
        .json(new ApiResponse(200, null, "Logged out successfully"));
    } catch (error) {
      next(error);
    }
  },

  async me(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return next(new ApiError(401, "Authentication required"));
      }

      const user = await authServices.getMe(req.user.userId);
      return res
        .status(200)
        .json(new ApiResponse(200, { user }, "Current user fetched"));
    } catch (error) {
      next(error);
    }
  },
};
