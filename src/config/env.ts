/**
 * Đọc và kiểm tra biến môi trường một chỗ duy nhất.
 * Thiếu / sai biến bắt buộc => báo lỗi rõ ràng (xem main.tsx) thay vì app gọi nhầm "undefined/api/v1/...".
 */
const raw = import.meta.env;

const trimSlash = (v?: string) => (v ?? "").trim().replace(/\/+$/, "");

const rawBackend = (raw.VITE_BACKEND_URL ?? "").trim();
/**
 * "same-origin": API nằm cùng tên miền với frontend (reverse proxy /api và /images về backend).
 * Khi đó cookie đăng nhập là first-party, không cần CORS.
 */
const SAME_ORIGIN = rawBackend === "same-origin" || rawBackend === "/";

export const ENV = {
  /** Gốc URL backend, không có "/" cuối. Rỗng = cùng origin với frontend */
  BACKEND_URL: SAME_ORIGIN ? "" : trimSlash(rawBackend),
  FRONTEND_URL: trimSlash(raw.VITE_FRONTEND_URL) || (typeof window !== "undefined" ? window.location.origin : ""),
  /** Public key của Stream (chat/video). Rỗng = tắt chat/video */
  STREAM_KEY: (raw.VITE_STREAM_KEY ?? "").trim(),
};

/** Danh sách lỗi cấu hình (rỗng = hợp lệ) */
export const getEnvErrors = (): string[] => {
  const errors: string[] = [];
  if (!rawBackend) errors.push("Thiếu VITE_BACKEND_URL (địa chỉ backend, ví dụ https://api.tenmien.vn)");
  else if (!SAME_ORIGIN && !/^https?:\/\/[^\s/]+/i.test(rawBackend))
    errors.push('VITE_BACKEND_URL phải bắt đầu bằng http:// hoặc https:// (hoặc đặt "same-origin")');
  return errors;
};

/** Origin của backend (dùng cho CSP / kiểm tra), rỗng nếu cùng origin */
export const backendOrigin = () => {
  try {
    return ENV.BACKEND_URL ? new URL(ENV.BACKEND_URL).origin : "";
  } catch {
    return "";
  }
};

type UploadFolder = "company" | "resume" | "user" | "avatar";

/** Ghép URL file ảnh/CV do backend phục vụ ở /images/<thư mục>/<tên file> */
export const backendFileUrl = (folder: UploadFolder, name?: string | null) => {
  if (!name) return "";
  // dữ liệu cũ có thể đã lưu sẵn URL đầy đủ (avatar Google...)
  if (/^https?:\/\//i.test(name)) return name;
  return `${ENV.BACKEND_URL}/images/${folder}/${encodeURIComponent(name)}`;
};
