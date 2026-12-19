import { useSyncExternalStore } from "react";
import { http } from "./axios-customize";
import type { IBackendRes } from "@/types/backend";

/**
 * Nhận biết backend đang chạy là bản cũ hay bản mới (nhánh go-live/optimize) để frontend
 * chạy được với CẢ HAI:
 *
 *   v2 = true  (bản mới): tìm kiếm q=, gợi ý, việc tương tự, việc đã lưu trên máy chủ, hồ sơ ứng viên,
 *                         quên mật khẩu, nhận việc qua email, phiên đăng nhập bằng cookie xoay vòng.
 *   v2 = false (bản cũ) : dùng API cũ; phần chưa có thì ẩn hoặc giảm cấp êm
 *                         (xem bảng trong GO-LIVE-FE-REPORT.md).
 *
 * Cách nhận biết: GET /api/v1/jobs/suggest?q=a
 *   - bản mới trả mảng gợi ý
 *   - bản cũ không có route này (rơi vào /jobs/:id) nên trả chuỗi "not found job" hoặc lỗi
 * Kết quả nhớ trong sessionStorage (bản cũ: 5 phút, để khi backend được nâng cấp thì tự chuyển).
 */
export interface BackendCaps {
  v2: boolean;
}

const KEY = "be_caps";
const TTL_V2 = 6 * 60 * 60 * 1000;
const TTL_LEGACY = 5 * 60 * 1000;

let caps: BackendCaps | null = null;
let pending: Promise<BackendCaps> | null = null;
const listeners = new Set<() => void>();

const readCache = (): BackendCaps | null => {
  try {
    const raw = window.sessionStorage.getItem(KEY);
    if (!raw) return null;
    const c = JSON.parse(raw) as { v2?: boolean; at?: number };
    const ttl = c.v2 ? TTL_V2 : TTL_LEGACY;
    return typeof c.at === "number" && Date.now() - c.at < ttl ? { v2: !!c.v2 } : null;
  } catch {
    return null;
  }
};

const writeCache = (c: BackendCaps) => {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify({ ...c, at: Date.now() }));
  } catch {
    /* bỏ qua */
  }
};

const notify = () => listeners.forEach((l) => l());

if (typeof window !== "undefined") caps = readCache();

const probe = async (): Promise<BackendCaps> => {
  const res = await http.get<IBackendRes<unknown>>("/api/v1/jobs/suggest?q=a", { skipAuth: true });
  const result = { v2: Array.isArray(res?.data) };
  // máy chủ không phản hồi (statusCode 0): không nhớ kết quả, lần sau thử lại
  if (Number(res?.statusCode) > 0) {
    caps = result;
    writeCache(result);
    notify();
  }
  return result;
};

/** Giá trị đã biết (null = chưa dò xong) */
export const getCaps = () => caps;

/** Chờ kết quả nhận biết backend (chỉ dò 1 lần, các nơi gọi dùng chung) */
export const ensureCaps = (): Promise<BackendCaps> => {
  if (caps) return Promise.resolve(caps);
  if (!pending) {
    pending = probe()
      .catch(() => ({ v2: false }))
      .finally(() => {
        pending = null;
      });
  }
  return pending;
};

/** Dùng trong test hoặc khi cần ép chế độ */
export const setCaps = (next: BackendCaps | null) => {
  caps = next;
  if (next) writeCache(next);
  else {
    try {
      window.sessionStorage.removeItem(KEY);
    } catch {
      /* bỏ qua */
    }
  }
  notify();
};

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

/** Hook: null khi chưa biết. Giao diện coi "chưa biết" như bản cũ (ẩn phần chỉ bản mới có). */
export const useBackendCaps = () => useSyncExternalStore(subscribe, getCaps, () => null);

/** true khi đã chắc chắn là backend bản mới */
export const useIsV2 = () => useBackendCaps()?.v2 === true;
