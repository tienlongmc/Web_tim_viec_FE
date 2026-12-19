/**
 * Access token chỉ giữ trong bộ nhớ (RAM), KHÔNG lưu localStorage/cookie JS.
 * refresh_token do backend đặt trong cookie httpOnly; tải lại trang => gọi /auth/refresh.
 */
let accessToken: string | null = null;

export const getAccessToken = () => accessToken;

export const setAccessToken = (token: string | null | undefined) => {
  accessToken = token || null;
};

export const clearAccessToken = () => {
  accessToken = null;
};

/** Dọn token cũ từ các bản trước (từng lưu localStorage) */
export const purgeLegacyToken = () => {
  try {
    window.localStorage.removeItem("access_token");
  } catch {
    /* trình duyệt chặn storage: bỏ qua */
  }
};
