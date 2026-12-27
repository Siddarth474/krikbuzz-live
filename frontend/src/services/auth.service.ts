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

const USER_STORAGE_KEY = "krikbuzz_user";

function saveStoredUser(user: AuthUser): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function getStoredUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function clearStoredUser(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(USER_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export const authService = {
  async signup(input: SignupInput): Promise<ApiResponse<AuthData>> {
    const { data } = await api.post<ApiResponse<AuthData>>(
      "/api/auth/signup",
      input
    );
    if (data.data?.user) {
      saveStoredUser(data.data.user);
    }
    return data;
  },

  async login(input: LoginInput): Promise<ApiResponse<AuthData>> {
    const { data } = await api.post<ApiResponse<AuthData>>(
      "/api/auth/login",
      input
    );
    if (data.data?.user) {
      saveStoredUser(data.data.user);
    }
    return data;
  },

  async refresh(): Promise<ApiResponse<AuthData>> {
    const { data } = await api.post<ApiResponse<AuthData>>("/api/auth/refresh");
    if (data.data?.user) {
      saveStoredUser(data.data.user);
    }
    return data;
  },

  async logout(): Promise<void> {
    try {
      await api.post("/api/auth/logout");
    } finally {
      clearStoredUser();
    }
  },

  async me(): Promise<AuthUser | null> {
    try {
      const { data } = await api.get<ApiResponse<{ user: AuthUser }>>(
        "/api/auth/me"
      );
      const user = data.data?.user ?? null;
      if (user) {
        saveStoredUser(user);
      } else {
        clearStoredUser();
      }
      return user;
    } catch {
      clearStoredUser();
      return null;
    }
  },
};
