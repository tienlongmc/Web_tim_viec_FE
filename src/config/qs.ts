/**
 * Ghép object thành query string (thay thư viện query-string):
 * bỏ giá trị undefined / null / rỗng, mã hóa khóa và giá trị, mảng nối bằng dấu phẩy.
 */
export const stringifyQuery = (params: Record<string, unknown>): string =>
  Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== "")
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(Array.isArray(v) ? v.join(",") : String(v))}`)
    .join("&");

/** Mã định danh tạm cho phần tử giao diện (danh sách file tải lên...), không dùng cho bảo mật */
export const tempId = () =>
  typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
