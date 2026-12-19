/**
 * Chỉ cho phép chuyển hướng tới đường dẫn nội bộ ("/abc?x=1#y").
 * Chặn: URL tuyệt đối, "//evil.com", "/\evil.com", "javascript:", ký tự điều khiển.
 */
export const safeRedirect = (target: string | null | undefined, fallback = "/"): string => {
  if (!target || typeof target !== "string") return fallback;
  let value = target.trim();
  try {
    value = decodeURIComponent(value);
  } catch {
    return fallback;
  }
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(value)) return fallback;
  if (!value.startsWith("/")) return fallback;
  if (value.startsWith("//") || value.startsWith("/\\")) return fallback;
  if (value.includes("\\")) return fallback;
  if (typeof window !== "undefined") {
    try {
      const url = new URL(value, window.location.origin);
      if (url.origin !== window.location.origin) return fallback;
      return url.pathname + url.search + url.hash;
    } catch {
      return fallback;
    }
  }
  return value;
};

/** Đường dẫn hiện tại để gắn vào ?callback= khi bắt đăng nhập */
export const currentPath = () =>
  typeof window === "undefined"
    ? "/"
    : window.location.pathname + window.location.search + window.location.hash;
