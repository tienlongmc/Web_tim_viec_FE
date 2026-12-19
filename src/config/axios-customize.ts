import axiosClient from "axios";
import type { AxiosError, AxiosRequestConfig, InternalAxiosRequestConfig } from "axios";
import { ENV } from "./env";
import { getAccessToken, setAccessToken } from "./token";

/**
 * Axios dùng chung cho toàn app (gọi qua `http` bên dưới).
 * - Gửi cookie (refresh_token httpOnly) bằng withCredentials.
 * - Gắn access token vào header Authorization.
 * - 401: gọi /auth/refresh ĐÚNG 1 lần (các request đồng thời dùng chung 1 promise),
 *   thành công thì gửi lại request; thất bại thì phát sự kiện "auth:expired" (không lặp).
 * - Trả về body JSON của backend ({statusCode, message, data}) cho cả trường hợp lỗi HTTP
 *   (`if (res.data) ... else res.message`). Lỗi mạng => message tiếng Việt, statusCode 0.
 *
 * Không dùng header tự đặt để điều khiển (chỉ dùng cờ trong config) => không phụ thuộc
 * danh sách header mà CORS của backend cho phép.
 */

declare module "axios" {
  interface AxiosRequestConfig {
    /**
     * API công khai (danh sách việc, công ty...): không gửi Authorization để luôn nhận
     * "góc nhìn khách" (backend mới trả cả tin hết hạn nếu người gọi là admin / nhà tuyển dụng).
     */
    skipAuth?: boolean;
    /** Không tự làm mới phiên khi 401 (chính lời gọi refresh, hoặc request đã thử lại 1 lần) */
    noRefresh?: boolean;
    /** 401 thì không phát "auth:expired" (dùng khi khôi phục phiên lúc mở app) */
    silentAuth?: boolean;
  }
}

export const REFRESH_URL = "/api/v1/auth/refresh";
const NO_REFRESH_URLS = [REFRESH_URL, "/api/v1/auth/login", "/api/v1/auth/logout"];

const instance = axiosClient.create({
  baseURL: ENV.BACKEND_URL,
  withCredentials: true,
  timeout: 30000,
});

export type RefreshResult = { access_token?: string; user?: unknown } | null;
let refreshPromise: Promise<RefreshResult> | null = null;
let lastRefreshStatus = 0;

/**
 * Mã HTTP của lần làm mới phiên gần nhất; 0 = không tới được máy chủ (mất mạng, máy chủ đang khởi động lại).
 * Dùng để phân biệt "máy chủ trả lời là không có phiên" với "chưa hỏi được máy chủ".
 */
export const getLastRefreshStatus = () => lastRefreshStatus;

/**
 * Làm mới phiên bằng cookie. Nhiều lời gọi cùng lúc dùng chung 1 promise.
 * Thành công: token mới được đặt vào bộ nhớ. Thất bại: trả null (KHÔNG tự xóa token đang có).
 */
export const refreshAccessToken = (): Promise<RefreshResult> => {
  if (!refreshPromise) {
    refreshPromise = (instance.get(REFRESH_URL, { noRefresh: true, skipAuth: true }) as unknown as Promise<{ statusCode?: number | string; data?: RefreshResult }>)
      .then((body) => {
        lastRefreshStatus = Number(body?.statusCode) || 0;
        const token = body?.data?.access_token;
        if (!token) return null;
        setAccessToken(token);
        return body.data as RefreshResult;
      })
      .catch(() => {
        lastRefreshStatus = 0;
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
    const config = error.config as InternalAxiosRequestConfig | undefined;
    const status = error.response?.status;
    const url = config?.url ?? "";

    if (config && status === 401 && !config.noRefresh && !config.skipAuth && !NO_REFRESH_URLS.some((u) => url.startsWith(u))) {
      const hadToken = !!getAccessToken();
      const result = await refreshAccessToken();
      if (result?.access_token) {
        config.noRefresh = true; // chỉ thử lại 1 lần
        config.headers.Authorization = `Bearer ${result.access_token}`;
        return instance.request(config);
      }
      if (hadToken && !config.silentAuth) emitExpired("Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.");
    }

    if (error.response?.data && typeof error.response.data === "object") return error.response.data;
    if (status) return { statusCode: status, message: `Máy chủ trả lỗi ${status}`, error: "HTTP_ERROR" };
    return {
      statusCode: 0,
      message:
        error.code === "ECONNABORTED"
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

/** Lỗi API đã chuẩn hóa (dùng với TanStack Query) */
export class ApiError extends Error {
  statusCode: number;
  constructor(message: string, statusCode: number) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
  }
}

/** Mã trạng thái 2xx */
export const isOk = (res: { statusCode?: number | string } | null | undefined) => {
  const code = Number(res?.statusCode);
  return code >= 200 && code < 300;
};

// Thông báo chung chung bằng tiếng Anh của framework: thay bằng câu tiếng Việt phù hợp ngữ cảnh
const GENERIC_MESSAGE =
  /^(unauthorized|forbidden( resource)?|bad request|not found|internal server error|too many requests|throttlerexception.*|cannot (get|post|put|patch|delete) .*)$/i;

/**
 * Lấy thông báo lỗi dễ đọc từ body lỗi của backend.
 * message có thể là mảng (lỗi validate) hoặc câu mặc định của framework => dùng `fallback`.
 */
export const getErrorMessage = (res: unknown, fallback = "Có lỗi xảy ra, vui lòng thử lại.") => {
  const body = res as { message?: unknown; statusCode?: number | string } | null | undefined;
  const raw = Array.isArray(body?.message) ? body?.message[0] : body?.message;
  if (typeof raw === "string" && raw.trim() && !GENERIC_MESSAGE.test(raw.trim())) return raw;
  const code = Number(body?.statusCode);
  if (code === 429) return "Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút.";
  if (code === 403) return "Bạn không có quyền thực hiện thao tác này.";
  if (code === 413) return "Tệp tải lên quá lớn.";
  return fallback;
};

export default instance;
