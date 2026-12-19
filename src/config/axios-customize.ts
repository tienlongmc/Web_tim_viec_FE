import axiosClient, { AxiosError, AxiosRequestConfig, InternalAxiosRequestConfig } from "axios";
import { ENV } from "./env";
import { clearAccessToken, getAccessToken, setAccessToken } from "./token";

/**
 * Axios dùng chung cho toàn app (gọi qua `http` bên dưới).
 * - Gửi cookie (refresh_token httpOnly) bằng withCredentials.
 * - Gắn access token (trong RAM) vào header Authorization.
 * - 401: gọi /auth/refresh ĐÚNG 1 lần (các request đồng thời dùng chung 1 promise),
 *   thành công thì gửi lại request; thất bại thì phát sự kiện "auth:expired" (không lặp).
 * - Trả về body JSON của backend ({statusCode, message, data}) cho cả trường hợp lỗi HTTP
 *   (giữ tương thích code cũ: `if (res.data) ... else res.message`). Lỗi mạng => message tiếng Việt.
 */

export const REFRESH_URL = "/api/v1/auth/refresh";
const NO_RETRY = "x-no-retry";
const SKIP_REFRESH_URLS = [REFRESH_URL, "/api/v1/auth/login", "/api/v1/auth/logout"];

const instance = axiosClient.create({
  baseURL: ENV.BACKEND_URL,
  withCredentials: true,
  timeout: 30000,
});

type RefreshResult = { access_token?: string; user?: unknown } | null;
let refreshPromise: Promise<RefreshResult> | null = null;

/** Gọi refresh; nhiều lời gọi cùng lúc dùng chung 1 promise */
export const refreshAccessToken = (): Promise<RefreshResult> => {
  if (!refreshPromise) {
    refreshPromise = (instance.get(REFRESH_URL, { headers: { [NO_RETRY]: "true" } }) as unknown as Promise<{ data?: RefreshResult }>)
      .then((body) => {
        const token = body?.data?.access_token;
        if (token) {
          setAccessToken(token);
          return body.data as RefreshResult;
        }
        clearAccessToken();
        return null;
      })
      .catch(() => {
        clearAccessToken();
        return null;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
};

const emitExpired = (message?: string) => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("auth:expired", { detail: { message } }));
  }
};

declare module "axios" {
  interface AxiosRequestConfig {
    /**
     * API công khai (danh sách việc, công ty...): không gửi Authorization để luôn nhận
     * "góc nhìn khách" (BE trả cả tin hết hạn nếu người gọi là admin/HR).
     */
    skipAuth?: boolean;
  }
}

instance.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getAccessToken();
  if (token && !config.skipAuth && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

instance.interceptors.response.use(
  (res) => res.data,
  async (error: AxiosError<Record<string, unknown>>) => {
    const config = error.config as (AxiosRequestConfig & { headers: Record<string, string> }) | undefined;
    const status = error.response?.status;
    const url = config?.url ?? "";

    if (config && status === 401 && !config.headers?.[NO_RETRY] && !SKIP_REFRESH_URLS.some((u) => url.startsWith(u))) {
      const hadToken = !!getAccessToken();
      const result = await refreshAccessToken();
      if (result?.access_token) {
        config.headers[NO_RETRY] = "true";
        config.headers.Authorization = `Bearer ${result.access_token}`;
        return instance.request(config);
      }
      if (hadToken) emitExpired("Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.");
    }

    if (error.response?.data) return error.response.data;
    return {
      statusCode: status ?? 0,
      message: error.code === "ECONNABORTED"
        ? "Máy chủ phản hồi quá lâu, vui lòng thử lại."
        : "Không kết nối được máy chủ, vui lòng kiểm tra mạng và thử lại.",
      error: error.code ?? "NETWORK_ERROR",
    };
  }
);

/**
 * Lớp gọi API có kiểu đúng: interceptor đã trả thẳng body JSON ({statusCode, message, data})
 * nên Promise chứa T (không phải AxiosResponse<T>).
 */
type Cfg = AxiosRequestConfig;
export const http = {
  get: <T>(url: string, config?: Cfg) => instance.get(url, config) as unknown as Promise<T>,
  delete: <T>(url: string, config?: Cfg) => instance.delete(url, config) as unknown as Promise<T>,
  post: <T>(url: string, data?: unknown, config?: Cfg) => instance.post(url, data, config) as unknown as Promise<T>,
  put: <T>(url: string, data?: unknown, config?: Cfg) => instance.put(url, data, config) as unknown as Promise<T>,
  patch: <T>(url: string, data?: unknown, config?: Cfg) => instance.patch(url, data, config) as unknown as Promise<T>,
};

/** Lỗi API đã chuẩn hóa (dùng với react-query) */
export class ApiError extends Error {
  statusCode: number;
  constructor(message: string, statusCode: number) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
  }
}

/** Lấy thông báo lỗi dễ đọc từ body lỗi của backend */
export const getErrorMessage = (res: unknown, fallback = "Có lỗi xảy ra, vui lòng thử lại.") => {
  const m = (res as { message?: unknown } | null | undefined)?.message;
  if (Array.isArray(m)) return m[0] ?? fallback;
  return typeof m === "string" && m ? m : fallback;
};

export default instance;
