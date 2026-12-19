import { refreshAccessToken } from "./axios-customize";
import { ensureCaps } from "./backend";
import { getAccessToken, isJwtExpired, readStoredToken, setAccessToken, setTokenPersistence, takeUrlToken } from "./token";

/**
 * Thiết lập / khôi phục phiên đăng nhập, chạy được với cả backend cũ lẫn mới.
 *
 * "cookie": token chỉ nằm trong RAM, tải lại trang thì làm mới bằng cookie httpOnly (backend mới).
 * "stored": token lưu thêm ở localStorage như bản frontend cũ. Chỉ dùng khi:
 *             - backend là bản cũ, hoặc
 *             - backend mới nhưng trình duyệt không gửi được cookie (frontend / backend khác tên miền gốc).
 */
export type SessionMode = "cookie" | "stored";

/** Gọi ngay sau khi đăng nhập thành công, với access token backend vừa trả */
export const establishSession = async (token: string): Promise<SessionMode> => {
  setAccessToken(token);
  const caps = await ensureCaps();
  if (!caps.v2) {
    setTokenPersistence(true);
    return "stored";
  }
  const refreshed = await refreshAccessToken();
  if (refreshed?.access_token) {
    setTokenPersistence(false);
    return "cookie";
  }
  setAccessToken(token);
  setTokenPersistence(true);
  return "stored";
};

/**
 * Gọi khi mở app: tìm lại phiên cũ. Trả true nếu đã có access token để dùng.
 * Luôn gỡ ?token= khỏi thanh địa chỉ; chỉ CHẤP NHẬN token trên URL khi backend là bản cũ
 * (bản cũ trả token đăng nhập Google theo cách này, bản mới thì không).
 */
export const restoreSession = async (): Promise<boolean> => {
  if (getAccessToken()) return true;
  const caps = await ensureCaps();
  const urlToken = takeUrlToken();
  const stored = readStoredToken();

  if (!caps.v2) {
    const token = urlToken && !isJwtExpired(urlToken) ? urlToken : stored;
    if (token) {
      setTokenPersistence(true);
      setAccessToken(token);
      return true;
    }
  }

  const refreshed = await refreshAccessToken();
  if (refreshed?.access_token) {
    setTokenPersistence(!caps.v2);
    return true;
  }
  if (stored) {
    setTokenPersistence(true);
    setAccessToken(stored);
    return true;
  }
  return false;
};
