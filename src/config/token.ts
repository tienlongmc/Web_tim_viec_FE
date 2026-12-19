/**
 * Access token.
 *
 * Mặc định chỉ giữ trong bộ nhớ (RAM): tải lại trang thì gọi /auth/refresh bằng cookie httpOnly.
 *
 * Chế độ "lưu tạm" (persist) chỉ bật khi KHÔNG thể làm mới phiên bằng cookie:
 *   - backend bản cũ (chưa có luồng cookie chuẩn), hoặc
 *   - trình duyệt chặn cookie của tên miền khác (frontend và backend khác tên miền gốc).
 * Khi đó token được lưu thêm ở localStorage (đúng như bản frontend cũ) để tải lại trang không mất phiên.
 * Backend mới + cookie hoạt động => không lưu gì ngoài RAM.
 */
const STORAGE_KEY = "access_token";
/**
 * Dấu hiệu "trình duyệt này có thể đang có phiên" (KHÔNG phải token, không nhạy cảm):
 *   "1" = vừa đăng nhập / đang có phiên, "0" = đã đăng xuất hoặc lần trước không có phiên.
 * Khách quay lại ("0") thì bỏ qua lời gọi /auth/refresh lúc mở app (đỡ 1 request lỗi 400 mỗi lần tải trang).
 */
const HINT_KEY = "session_hint";

let accessToken: string | null = null;
let persist = false;

const storage = (): Storage | null => {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null; // trình duyệt chặn storage
  }
};

const writeStored = (token: string | null) => {
  try {
    if (token) storage()?.setItem(STORAGE_KEY, token);
    else storage()?.removeItem(STORAGE_KEY);
  } catch {
    /* hết dung lượng / bị chặn: bỏ qua */
  }
};

/** Đọc phần payload của JWT (không kiểm tra chữ ký - chỉ để xem hạn dùng) */
const decodePayload = (token: string): { exp?: number } | null => {
  try {
    const part = token.split(".")[1];
    if (!part) return null;
    const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=")));
  } catch {
    return null;
  }
};

/** Token sai định dạng hoặc đã hết hạn (trừ hao 30 giây) */
export const isJwtExpired = (token: string, skewSeconds = 30): boolean => {
  const payload = decodePayload(token);
  if (!payload) return true;
  if (typeof payload.exp !== "number") return false;
  return payload.exp * 1000 <= Date.now() + skewSeconds * 1000;
};

export const getAccessToken = () => accessToken;

export const setAccessToken = (token: string | null | undefined) => {
  accessToken = token || null;
  if (persist) writeStored(accessToken);
};

/** Bật / tắt lưu tạm token. Tắt => xóa bản lưu cũ. */
export const setTokenPersistence = (on: boolean) => {
  persist = on;
  writeStored(on ? accessToken : null);
};

export const isTokenPersisted = () => persist;

/** Token còn hạn đã lưu từ lần trước (chế độ lưu tạm), không có thì null */
export const readStoredToken = (): string | null => {
  try {
    const token = storage()?.getItem(STORAGE_KEY) ?? null;
    if (token && !isJwtExpired(token)) return token;
    if (token) storage()?.removeItem(STORAGE_KEY);
    return null;
  } catch {
    return null;
  }
};

export const getSessionHint = (): "1" | "0" | null => {
  try {
    const v = storage()?.getItem(HINT_KEY);
    return v === "1" || v === "0" ? v : null;
  } catch {
    return null;
  }
};

export const setSessionHint = (value: "1" | "0") => {
  try {
    storage()?.setItem(HINT_KEY, value);
  } catch {
    /* bỏ qua */
  }
};

/** Đăng xuất / hết phiên: xóa token ở mọi nơi */
export const clearAccessToken = () => {
  accessToken = null;
  persist = false;
  writeStored(null);
  setSessionHint("0");
};

/**
 * Backend bản cũ trả token đăng nhập Google qua URL (?token=...).
 * Luôn gỡ tham số này khỏi thanh địa chỉ + lịch sử ngay; trả về giá trị để nơi gọi quyết định có dùng không.
 */
export const takeUrlToken = (): string | null => {
  if (typeof window === "undefined") return null;
  try {
    const url = new URL(window.location.href);
    const token = url.searchParams.get("token");
    if (token === null) return null;
    url.searchParams.delete("token");
    window.history.replaceState(window.history.state, document.title, url.pathname + url.search + url.hash);
    return token || null;
  } catch {
    return null;
  }
};
