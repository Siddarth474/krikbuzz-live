import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_BACKEND_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

const SKIP_REFRESH_PATHS = [
  "/api/auth/login",
  "/api/auth/signup",
  "/api/auth/refresh",
];

let refreshPromise: Promise<void> | null = null;

async function refreshAccessToken(): Promise<void> {
  await api.post("/api/auth/refresh");
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;
    const status = error.response?.status;
    const url = originalRequest?.url ?? "";

    const shouldSkip =
      !originalRequest ||
      status !== 401 ||
      originalRequest._retry ||
      SKIP_REFRESH_PATHS.some((path) => url.includes(path));

    if (shouldSkip) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      // Share a single refresh call across concurrent 401 responses
      if (!refreshPromise) {
        refreshPromise = refreshAccessToken().finally(() => {
          refreshPromise = null;
        });
      }

      await refreshPromise;
      return api(originalRequest);
    } catch {
      return Promise.reject(error);
    }
  }
);
