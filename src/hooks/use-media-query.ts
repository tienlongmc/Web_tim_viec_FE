import { useCallback, useSyncExternalStore } from "react";

/**
 * Theo dõi media query bằng CSS (không dò user-agent). Giá trị đúng ngay từ lần render đầu
 * nên không bị nháy bố cục desktop -> mobile.
 */
export const useMediaQuery = (query: string): boolean => {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (typeof window === "undefined" || !window.matchMedia) return () => undefined;
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    [query]
  );
  return useSyncExternalStore(
    subscribe,
    () => (typeof window !== "undefined" && !!window.matchMedia ? window.matchMedia(query).matches : false),
    () => false
  );
};

/** Các mốc dùng chung với styles/global.scss */
export const MQ = {
  /** Điện thoại */
  mobile: "(max-width: 767px)",
  /** Điện thoại + máy tính bảng dọc: bộ lọc tìm việc chuyển thành ngăn kéo */
  compact: "(max-width: 991px)",
  /** Thiết bị cảm ứng (không rê chuột được) */
  touch: "(hover: none)",
} as const;

export const useIsMobile = () => useMediaQuery(MQ.mobile);
export const useIsCompact = () => useMediaQuery(MQ.compact);
