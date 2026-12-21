import { getLastRefreshStatus, refreshAccessToken } from "./axios-customize";
import { ensureCaps } from "./backend";
import { getAccessToken, getSessionHint, isJwtExpired, readStoredToken, setAccessToken, setSessionHint, setTokenPersistence, takeUrlToken } from "./token";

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
  setSessionHint("1");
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
      setSessionHint("1");
      return true;
    }
    // Backend cũ không làm mới được phiên bằng cookie => không gọi /auth/refresh (chỉ sinh 1 request lỗi).
    // Không ghi dấu "hết phiên": nếu vừa rồi chỉ là dò backend thất bại thì lần mở sau vẫn thử lại.
    return false;
  }

  // Chỉ hỏi máy chủ khi trình duyệt này đã từng đăng nhập (dấu hiệu "1", ghi lúc đăng nhập / đăng nhập Google).
  // Khách chưa từng đăng nhập hoặc đã đăng xuất: không gọi refresh (tránh 1 request lỗi 400 mỗi lần mở trang).
  if (getSessionHint() !== "1" && !stored) return false;

  const refreshed = await refreshAccessToken();
  if (refreshed?.access_token) {
    setTokenPersistence(false);
    setSessionHint("1");
    return true;
  }
  if (stored) {
    setTokenPersistence(true);
    setAccessToken(stored);
    setSessionHint("1");
    return true;
  }
  // Chỉ ghi "không có phiên" khi máy chủ đã TRẢ LỜI như vậy. Mất mạng / máy chủ đang khởi động lại (mã 0, 5xx)
  // thì giữ nguyên dấu hiệu: lần mở sau thử lại, người đang đăng nhập không bị văng ra.
  const status = getLastRefreshStatus();
  if (status >= 200 && status < 500) setSessionHint("0");
  return false;
};
