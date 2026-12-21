import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../axios-customize", async (orig) => ({
  ...(await orig<typeof import("../axios-customize")>()),
  refreshAccessToken: vi.fn(),
  getLastRefreshStatus: vi.fn(),
}));
vi.mock("../backend", () => ({ ensureCaps: vi.fn() }));

import { getLastRefreshStatus, refreshAccessToken } from "../axios-customize";
import { ensureCaps } from "../backend";
import { establishSession, restoreSession } from "../session";
import {
  clearAccessToken,
  getAccessToken,
  getSessionHint,
  isJwtExpired,
  isTokenPersisted,
  readStoredToken,
  setAccessToken,
  setSessionHint,
  setTokenPersistence,
  takeUrlToken,
} from "../token";

const refresh = vi.mocked(refreshAccessToken);
const refreshStatus = vi.mocked(getLastRefreshStatus);
const caps = vi.mocked(ensureCaps);

/** JWT giả (không ký) với hạn dùng tính bằng giây kể từ bây giờ */
const jwt = (expiresInSeconds: number, tag = "a") =>
  ["header", btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + expiresInSeconds, tag })), "sig"].join(".");

const stored = () => window.localStorage.getItem("access_token");

beforeEach(() => {
  clearAccessToken();
  window.localStorage.removeItem("session_hint"); // như người mới vào lần đầu
  window.history.replaceState({}, "", "/");
  refresh.mockReset();
  refreshStatus.mockReset();
  refreshStatus.mockReturnValue(400); // mặc định: máy chủ trả lời "không có phiên"
});

describe("token", () => {
  it("mặc định chỉ giữ trong RAM, không ghi localStorage", () => {
    setAccessToken("abc");
    expect(getAccessToken()).toBe("abc");
    expect(stored()).toBeNull();
  });

  it("bật lưu tạm thì ghi localStorage, tắt thì xóa", () => {
    setAccessToken("abc");
    setTokenPersistence(true);
    expect(stored()).toBe("abc");
    setAccessToken("def");
    expect(stored()).toBe("def");
    setTokenPersistence(false);
    expect(stored()).toBeNull();
    expect(getAccessToken()).toBe("def");
  });

  it("đăng xuất xóa token ở mọi nơi", () => {
    setAccessToken("abc");
    setTokenPersistence(true);
    clearAccessToken();
    expect(getAccessToken()).toBeNull();
    expect(stored()).toBeNull();
    expect(isTokenPersisted()).toBe(false);
  });

  it("nhận biết token hết hạn / sai định dạng", () => {
    expect(isJwtExpired(jwt(3600))).toBe(false);
    expect(isJwtExpired(jwt(-10))).toBe(true);
    expect(isJwtExpired(jwt(10))).toBe(true); // còn dưới 30 giây coi như hết hạn
    expect(isJwtExpired("khong-phai-jwt")).toBe(true);
  });

  it("token đã lưu mà hết hạn thì bị bỏ", () => {
    window.localStorage.setItem("access_token", jwt(-60));
    expect(readStoredToken()).toBeNull();
    expect(stored()).toBeNull();
  });

  it("gỡ ?token= khỏi URL và giữ nguyên tham số khác", () => {
    window.history.replaceState({}, "", "/viec-lam?q=react&token=SECRET&page=2#top");
    expect(takeUrlToken()).toBe("SECRET");
    expect(window.location.search).toBe("?q=react&page=2");
    expect(window.location.hash).toBe("#top");
    expect(takeUrlToken()).toBeNull();
  });
});

describe("establishSession (ngay sau khi đăng nhập)", () => {
  it("backend mới + cookie hoạt động: token chỉ nằm trong RAM", async () => {
    caps.mockResolvedValue({ v2: true });
    refresh.mockImplementation(async () => {
      setAccessToken("token-moi");
      return { access_token: "token-moi" };
    });
    expect(await establishSession("token-dang-nhap")).toBe("cookie");
    expect(getAccessToken()).toBe("token-moi");
    expect(stored()).toBeNull();
  });

  it("backend mới nhưng cookie không dùng được: lưu tạm để tải lại trang không mất phiên", async () => {
    caps.mockResolvedValue({ v2: true });
    refresh.mockResolvedValue(null);
    expect(await establishSession("token-dang-nhap")).toBe("stored");
    expect(getAccessToken()).toBe("token-dang-nhap");
    expect(stored()).toBe("token-dang-nhap");
  });

  it("backend cũ: lưu như bản frontend cũ, không gọi refresh", async () => {
    caps.mockResolvedValue({ v2: false });
    expect(await establishSession("token-cu")).toBe("stored");
    expect(stored()).toBe("token-cu");
    expect(refresh).not.toHaveBeenCalled();
  });
});

describe("restoreSession (khi mở app)", () => {
  it("backend mới: làm mới bằng cookie, không lưu token", async () => {
    setSessionHint("1");
    caps.mockResolvedValue({ v2: true });
    refresh.mockImplementation(async () => {
      setAccessToken("tu-cookie");
      return { access_token: "tu-cookie" };
    });
    expect(await restoreSession()).toBe(true);
    expect(getAccessToken()).toBe("tu-cookie");
    expect(stored()).toBeNull();
  });

  it("backend mới: KHÔNG nhận token trên URL (chống gài phiên đăng nhập) nhưng vẫn gỡ khỏi URL", async () => {
    caps.mockResolvedValue({ v2: true });
    refresh.mockResolvedValue(null);
    window.history.replaceState({}, "", `/?token=${jwt(3600)}`);
    expect(await restoreSession()).toBe(false);
    expect(getAccessToken()).toBeNull();
    expect(window.location.search).toBe("");
  });

  it("backend mới, cookie hỏng: dùng token lưu tạm lần trước", async () => {
    const token = jwt(600);
    window.localStorage.setItem("access_token", token);
    caps.mockResolvedValue({ v2: true });
    refresh.mockResolvedValue(null);
    expect(await restoreSession()).toBe(true);
    expect(getAccessToken()).toBe(token);
  });

  it("backend cũ: dùng token đã lưu, không cần gọi refresh", async () => {
    const token = jwt(600);
    window.localStorage.setItem("access_token", token);
    caps.mockResolvedValue({ v2: false });
    expect(await restoreSession()).toBe(true);
    expect(getAccessToken()).toBe(token);
    expect(refresh).not.toHaveBeenCalled();
  });

  it("backend cũ: nhận token đăng nhập Google trên URL rồi gỡ khỏi thanh địa chỉ", async () => {
    const token = jwt(600, "google");
    caps.mockResolvedValue({ v2: false });
    window.history.replaceState({}, "", `/?token=${token}`);
    expect(await restoreSession()).toBe(true);
    expect(getAccessToken()).toBe(token);
    expect(stored()).toBe(token);
    expect(window.location.search).toBe("");
  });

  it("backend cũ: token trên URL đã hết hạn thì bỏ qua", async () => {
    caps.mockResolvedValue({ v2: false });
    refresh.mockResolvedValue(null);
    window.history.replaceState({}, "", `/?token=${jwt(-100)}`);
    expect(await restoreSession()).toBe(false);
    expect(getAccessToken()).toBeNull();
  });

  it("backend cũ, khách: không gọi refresh (bản cũ không làm mới được phiên) và không ghi dấu hết phiên", async () => {
    caps.mockResolvedValue({ v2: false });
    expect(await restoreSession()).toBe(false);
    expect(refresh).not.toHaveBeenCalled();
    expect(getSessionHint()).toBeNull();
  });

  it("mất mạng lúc làm mới phiên: không ghi dấu hết phiên, lần mở sau thử lại và vào được", async () => {
    setSessionHint("1"); // người đang đăng nhập
    caps.mockResolvedValue({ v2: true });
    refresh.mockResolvedValue(null);
    refreshStatus.mockReturnValue(0); // không tới được máy chủ
    expect(await restoreSession()).toBe(false);
    expect(getSessionHint()).toBe("1");

    refreshStatus.mockReturnValue(502); // máy chủ đang khởi động lại
    expect(await restoreSession()).toBe(false);
    expect(getSessionHint()).toBe("1");

    refresh.mockImplementation(async () => {
      setAccessToken("tu-cookie");
      return { access_token: "tu-cookie" };
    });
    expect(await restoreSession()).toBe(true);
    expect(refresh).toHaveBeenCalledTimes(3);
  });

  it("khách chưa từng đăng nhập: không gọi refresh (không có lỗi 400 trong console)", async () => {
    caps.mockResolvedValue({ v2: true });
    refresh.mockResolvedValue(null);
    expect(await restoreSession()).toBe(false);
    expect(refresh).not.toHaveBeenCalled();
  });

  it("đã đăng xuất (dấu hiệu = 0): không gọi refresh", async () => {
    setSessionHint("0");
    caps.mockResolvedValue({ v2: true });
    expect(await restoreSession()).toBe(false);
    expect(refresh).not.toHaveBeenCalled();
  });

  it("đã đăng nhập rồi tải lại trang: vẫn khôi phục phiên bằng cookie", async () => {
    caps.mockResolvedValue({ v2: true });
    refresh.mockImplementation(async () => {
      setAccessToken("token-dang-nhap");
      return { access_token: "token-dang-nhap" };
    });
    await establishSession("token-dang-nhap"); // đăng nhập => dấu hiệu "1"
    refresh.mockClear();

    // Tải lại trang: RAM mất token, chỉ còn cookie + dấu hiệu
    setAccessToken(null);
    refresh.mockImplementation(async () => {
      setAccessToken("tu-cookie");
      return { access_token: "tu-cookie" };
    });
    expect(await restoreSession()).toBe(true);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(getAccessToken()).toBe("tu-cookie");
  });

  it("cookie hết hạn sau khi đã đăng nhập: thử 1 lần rồi ghi dấu hết phiên, lần sau không gọi nữa", async () => {
    setSessionHint("1");
    caps.mockResolvedValue({ v2: true });
    refresh.mockResolvedValue(null);
    expect(await restoreSession()).toBe(false);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(getSessionHint()).toBe("0");

    expect(await restoreSession()).toBe(false);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("đăng nhập đánh dấu có phiên, đăng xuất đánh dấu hết phiên", async () => {
    caps.mockResolvedValue({ v2: true });
    refresh.mockResolvedValue({ access_token: "x" });
    await establishSession("token");
    expect(getSessionHint()).toBe("1");
    clearAccessToken();
    expect(getSessionHint()).toBe("0");
  });

  it("sau khi đăng nhập ở tab khác (dấu hiệu = 1): tab này khôi phục phiên bằng cookie", async () => {
    setSessionHint("1");
    caps.mockResolvedValue({ v2: true });
    refresh.mockImplementation(async () => {
      setAccessToken("tu-cookie");
      return { access_token: "tu-cookie" };
    });
    expect(await restoreSession()).toBe(true);
    expect(refresh).toHaveBeenCalledTimes(1);
  });
});
