import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from "axios";
import { AxiosError } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from "vitest";
import instance, { getErrorMessage, getLastRefreshStatus, http, REFRESH_URL, refreshAccessToken } from "../axios-customize";
import { clearAccessToken, getAccessToken, setAccessToken } from "../token";

/**
 * Thay tầng mạng của axios bằng hàm giả: mỗi test tự quyết định backend trả gì.
 */
type Handler = (config: InternalAxiosRequestConfig) => { status: number; data?: unknown } | Promise<{ status: number; data?: unknown }>;

const calls: InternalAxiosRequestConfig[] = [];
const useBackend = (handler: Handler) => {
  const adapter: AxiosAdapter = async (config) => {
    calls.push(config);
    const { status, data } = await handler(config);
    const response = { status, data, statusText: "", headers: {}, config } as AxiosResponse;
    if (status >= 200 && status < 300) return response;
    throw new AxiosError(`HTTP ${status}`, String(status), config, null, response);
  };
  instance.defaults.adapter = adapter;
};

const urls = () => calls.map((c) => c.url);
const auth = (c: InternalAxiosRequestConfig) => c.headers.Authorization as string | undefined;

let expired: Mock<(e: Event) => void>;

beforeEach(() => {
  calls.length = 0;
  clearAccessToken();
  expired = vi.fn<(e: Event) => void>();
  window.addEventListener("auth:expired", expired);
});

afterEach(() => {
  window.removeEventListener("auth:expired", expired);
});

describe("interceptor", () => {
  it("gắn access token và trả thẳng body của backend", async () => {
    setAccessToken("T1");
    useBackend(() => ({ status: 200, data: { statusCode: 200, message: "ok", data: { id: 1 } } }));
    const res = await http.get<{ data: { id: number } }>("/api/v1/users/profile");
    expect(res.data.id).toBe(1);
    expect(auth(calls[0])).toBe("Bearer T1");
  });

  it("API công khai (skipAuth) không gửi Authorization dù đang đăng nhập", async () => {
    setAccessToken("T1");
    useBackend(() => ({ status: 200, data: { statusCode: 200, data: [] } }));
    await http.get("/api/v1/jobs?current=1", { skipAuth: true });
    expect(auth(calls[0])).toBeUndefined();
  });

  it("401: làm mới phiên 1 lần rồi gửi lại request với token mới", async () => {
    setAccessToken("HET-HAN");
    useBackend((c) => {
      if (c.url === REFRESH_URL) return { status: 200, data: { statusCode: 200, data: { access_token: "MOI" } } };
      if (auth(c) === "Bearer MOI") return { status: 200, data: { statusCode: 200, data: "xong" } };
      return { status: 401, data: { statusCode: 401, message: "Unauthorized" } };
    });
    const res = await http.get<{ data: string }>("/api/v1/resumes/by-user");
    expect(res.data).toBe("xong");
    expect(urls()).toEqual(["/api/v1/resumes/by-user", REFRESH_URL, "/api/v1/resumes/by-user"]);
    expect(getAccessToken()).toBe("MOI");
    expect(expired).not.toHaveBeenCalled();
  });

  it("nhiều request cùng bị 401 chỉ gọi refresh đúng 1 lần", async () => {
    setAccessToken("HET-HAN");
    useBackend(async (c) => {
      if (c.url === REFRESH_URL) {
        await new Promise((r) => setTimeout(r, 20));
        return { status: 200, data: { statusCode: 200, data: { access_token: "MOI" } } };
      }
      return auth(c) === "Bearer MOI" ? { status: 200, data: { statusCode: 200, data: c.url } } : { status: 401, data: { statusCode: 401 } };
    });
    const results = await Promise.all([http.get("/a"), http.get("/b"), http.get("/c")]);
    expect(results).toHaveLength(3);
    expect(urls().filter((u) => u === REFRESH_URL)).toHaveLength(1);
  });

  it("refresh thất bại: không lặp vô hạn, báo hết phiên đúng 1 lần, trả body lỗi", async () => {
    setAccessToken("HET-HAN");
    useBackend((c) => (c.url === REFRESH_URL ? { status: 400, data: { statusCode: 400, message: "Refresh token không hợp lệ" } } : { status: 401, data: { statusCode: 401, message: "Unauthorized" } }));
    const res = await http.get<{ statusCode: number }>("/api/v1/users/profile");
    expect(res.statusCode).toBe(401);
    expect(urls()).toEqual(["/api/v1/users/profile", REFRESH_URL]);
    expect(expired).toHaveBeenCalledTimes(1);
  });

  it("request sau khi thử lại vẫn 401 thì dừng (không refresh lần 2)", async () => {
    setAccessToken("HET-HAN");
    useBackend((c) => (c.url === REFRESH_URL ? { status: 200, data: { statusCode: 200, data: { access_token: "MOI" } } } : { status: 401, data: { statusCode: 401 } }));
    await http.get("/api/v1/users/profile");
    expect(urls()).toEqual(["/api/v1/users/profile", REFRESH_URL, "/api/v1/users/profile"]);
  });

  it("khách (chưa có token) bị 401 thì không báo hết phiên", async () => {
    useBackend((c) => (c.url === REFRESH_URL ? { status: 400, data: { statusCode: 400 } } : { status: 401, data: { statusCode: 401 } }));
    await http.get("/api/v1/users/profile");
    expect(expired).not.toHaveBeenCalled();
  });

  it("khôi phục phiên lúc mở app (silentAuth) không báo hết phiên", async () => {
    setAccessToken("CU");
    useBackend((c) => (c.url === REFRESH_URL ? { status: 400, data: { statusCode: 400 } } : { status: 401, data: { statusCode: 401 } }));
    await http.get("/api/v1/auth/account", { silentAuth: true });
    expect(expired).not.toHaveBeenCalled();
  });

  it("đăng nhập sai (401 ở /auth/login) không gọi refresh", async () => {
    useBackend(() => ({ status: 401, data: { statusCode: 401, message: "Username/password không hợp lệ" } }));
    const res = await http.post<{ message: string }>("/api/v1/auth/login", { username: "a", password: "b" });
    expect(res.message).toBe("Username/password không hợp lệ");
    expect(urls()).toEqual(["/api/v1/auth/login"]);
  });

  it("lỗi mạng trả về thông báo tiếng Việt với statusCode 0", async () => {
    instance.defaults.adapter = async (config) => {
      throw new AxiosError("Network Error", "ERR_NETWORK", config);
    };
    const res = await http.get<{ statusCode: number; message: string }>("/api/v1/jobs", { skipAuth: true });
    expect(res.statusCode).toBe(0);
    expect(res.message).toMatch(/Không kết nối được máy chủ/);
  });

  it("ghi lại mã trả lời của lần làm mới phiên: phân biệt 'không có phiên' với 'không tới được máy chủ'", async () => {
    useBackend(() => ({ status: 400, data: { statusCode: 400, message: "Refresh token không hợp lệ" } }));
    expect(await refreshAccessToken()).toBeNull();
    expect(getLastRefreshStatus()).toBe(400);

    instance.defaults.adapter = async (config) => {
      throw new AxiosError("Network Error", "ERR_NETWORK", config);
    };
    expect(await refreshAccessToken()).toBeNull();
    expect(getLastRefreshStatus()).toBe(0);

    useBackend(() => ({ status: 200, data: { statusCode: 200, data: { access_token: "MOI" } } }));
    expect((await refreshAccessToken())?.access_token).toBe("MOI");
    expect(getLastRefreshStatus()).toBe(200);
    expect(getAccessToken()).toBe("MOI");
  });
});

describe("getErrorMessage", () => {
  it("ưu tiên thông báo của backend, lấy phần tử đầu nếu là mảng", () => {
    expect(getErrorMessage({ statusCode: 400, message: ["Email không đúng định dạng", "x"] })).toBe("Email không đúng định dạng");
    expect(getErrorMessage({ statusCode: 409, message: "Bạn đã ứng tuyển công việc này rồi" })).toBe("Bạn đã ứng tuyển công việc này rồi");
  });
  it("câu mặc định tiếng Anh của framework được thay bằng câu tiếng Việt", () => {
    expect(getErrorMessage({ statusCode: 401, message: "Unauthorized" }, "Sai email hoặc mật khẩu")).toBe("Sai email hoặc mật khẩu");
    expect(getErrorMessage({ statusCode: 404, message: "Cannot GET /api/v1/users/saved-jobs" }, "Chưa hỗ trợ")).toBe("Chưa hỗ trợ");
    expect(getErrorMessage({ statusCode: 429, message: "ThrottlerException: Too Many Requests" })).toMatch(/quá nhanh/);
    expect(getErrorMessage({ statusCode: 403, message: "Forbidden resource" })).toMatch(/không có quyền/);
    expect(getErrorMessage(undefined, "Lỗi")).toBe("Lỗi");
  });
});
