import axios from "axios";
import { api } from "@/lib/api";

export type UserRole = "FAN" | "ADMIN";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface AuthData {
  user: AuthUser;
  accessToken: string;
}

export interface ApiResponse<T> {
  success: boolean;
  statusCode: number;
  message: string;
  data: T;
}

export interface ApiErrorResponse {
  success: false;
  statusCode: number;
  message: string;
  errors?: Array<string | { message?: string; path?: Array<string | number> }>;
  data: null;
}

export interface SignupInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export function getApiErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again."
): string {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    const firstError = error.response?.data?.errors?.[0];
    const firstIssue =
      typeof firstError === "string" ? firstError : firstError?.message;
    return firstIssue || error.response?.data?.message || error.message || fallback;
  }
  if (error instanceof Error) return error.message;
  return fallback;
}

export const authService = {
  async signup(input: SignupInput): Promise<ApiResponse<AuthData>> {
    const { data } = await api.post<ApiResponse<AuthData>>(
      "/api/auth/signup",
      input
    );
    return data;
  },

  async login(input: LoginInput): Promise<ApiResponse<AuthData>> {
    const { data } = await api.post<ApiResponse<AuthData>>(
      "/api/auth/login",
      input
    );
    return data;
  },

  async refresh(): Promise<ApiResponse<AuthData>> {
    const { data } = await api.post<ApiResponse<AuthData>>("/api/auth/refresh");
    return data;
  },
};
