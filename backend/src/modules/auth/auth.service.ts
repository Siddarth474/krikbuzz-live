import bcrypt from "bcryptjs";
import jwt, { type SignOptions } from "jsonwebtoken";
import { prisma } from "../../lib/prisma.js";
import { ApiError } from "../../utils/apiError.js";
import type { AuthPayload } from "../../middlewares/authenticate.js";
import type { LoginInput, SignupInput } from "./auth.schema.js";

export const ACCESS_TOKEN_EXPIRY = (process.env.JWT_ACCESS_SECRET_EXPIRY ||
  "15m") as SignOptions["expiresIn"];
export const REFRESH_TOKEN_EXPIRY = (process.env.JWT_REFRESH_SECRET_EXPIRY ||
  "7d") as SignOptions["expiresIn"];
const REFRESH_TOKEN_MS = 7 * 24 * 60 * 60 * 1000;

const generateAccessToken = (payload: AuthPayload): string => {
  const secret = process.env.JWT_ACCESS_SECRET;
  if (!secret) {
    throw new ApiError(500, "JWT access secret is not configured");
  }
  return jwt.sign(payload, secret, { expiresIn: ACCESS_TOKEN_EXPIRY });
};

const generateRefreshToken = (payload: AuthPayload): string => {
  const secret = process.env.JWT_REFRESH_SECRET;
  if (!secret) {
    throw new ApiError(500, "JWT refresh secret is not configured");
  }
  return jwt.sign(payload, secret, { expiresIn: REFRESH_TOKEN_EXPIRY });
};

const generateTokens = (payload: AuthPayload) => {
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);
  return { accessToken, refreshToken };
};

export const authServices = {
  async signup(input: SignupInput) {
    const existingUser = await prisma.user.findUnique({
      where: { email: input.email },
    });

    if (existingUser) {
      throw new ApiError(409, "User with this email already exists");
    }

    const hashedPassword = await bcrypt.hash(input.password, 10);

    const user = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        password: hashedPassword,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    const { accessToken, refreshToken } = generateTokens({
      userId: user.id,
      role: user.role,
    });

    await prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt: new Date(Date.now() + REFRESH_TOKEN_MS),
      },
    });

    return { user, accessToken, refreshToken };
  },

  async login(input: LoginInput) {
    const user = await prisma.user.findUnique({
      where: { email: input.email },
    });

    if (!user) {
      throw new ApiError(401, "Invalid email or password");
    }

    const isPasswordValid = await bcrypt.compare(input.password, user.password);
    if (!isPasswordValid) {
      throw new ApiError(401, "Invalid email or password");
    }

    const { accessToken, refreshToken } = generateTokens({
      userId: user.id,
      role: user.role,
    });

    await prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt: new Date(Date.now() + REFRESH_TOKEN_MS),
      },
    });

    const safeUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    };

    return { user: safeUser, accessToken, refreshToken };
  },

  async refreshToken(token: string) {
    const secret = process.env.JWT_REFRESH_SECRET;
    if (!secret) {
      throw new ApiError(500, "JWT refresh secret is not configured");
    }

    let decoded: AuthPayload;
    try {
      decoded = jwt.verify(token, secret) as AuthPayload;
    } catch {
      throw new ApiError(401, "Invalid or expired refresh token");
    }

    const storedToken = await prisma.refreshToken.findUnique({
      where: { token },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            createdAt: true,
          },
        },
      },
    });

    if (
      !storedToken ||
      storedToken.revoked ||
      storedToken.expiresAt < new Date() ||
      storedToken.userId !== decoded.userId
    ) {
      throw new ApiError(401, "Refresh token is invalid, revoked, or expired");
    }

    await prisma.refreshToken.update({
      where: { id: storedToken.id },
      data: { revoked: true },
    });

    const { accessToken, refreshToken: newRefreshToken } = generateTokens({
      userId: storedToken.user.id,
      role: storedToken.user.role,
    });

    await prisma.refreshToken.create({
      data: {
        token: newRefreshToken,
        userId: storedToken.user.id,
        expiresAt: new Date(Date.now() + REFRESH_TOKEN_MS),
      },
    });

    return {
      user: storedToken.user,
      accessToken,
      refreshToken: newRefreshToken,
    };
  },

  async logout(refreshToken?: string) {
    if (!refreshToken) return;

    await prisma.refreshToken.updateMany({
      where: {
        token: refreshToken,
        revoked: false,
      },
      data: {
        revoked: true,
      },
    });
  },

  async getMe(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    return user;
  },
};
