import { matchRoutes } from "react-router-dom";
import type { RouteObject } from "react-router-dom";

/**
 * Sổ đăng ký route để tải trước chunk của trang sắp tới
 * (khi rê chuột / chạm vào link, và trong lúc trang cũ đang mờ đi).
 * Tách riêng file để header, layout dùng được mà không import vòng với routes.tsx.
 */
let groups: RouteObject[][] = [];

export const registerRoutes = (...routeGroups: RouteObject[][]) => {
  groups = routeGroups;
};

type Preloadable = { preload?: () => Promise<unknown> };

/** Tải trước code của trang ứng với đường dẫn. Luôn resolve (lỗi mạng bỏ qua). */
export const preloadPath = (path: string): Promise<unknown> => {
  const pathname = path.split(/[?#]/)[0] || "/";
  const jobs: Promise<unknown>[] = [];
  groups.forEach((routes) => {
    matchRoutes(routes, pathname)?.forEach((m) => {
      const preload = (m.route.handle as Preloadable | undefined)?.preload;
      if (preload) jobs.push(preload().catch(() => undefined));
    });
  });
  return Promise.all(jobs);
};

type PathHook = (pathname: string) => void;
const hooks = new Set<PathHook>();
/** Đăng ký việc cần làm thêm khi người dùng sắp mở 1 đường dẫn (ví dụ tải trước dữ liệu) */
export const onLinkIntent = (hook: PathHook) => {
  hooks.add(hook);
  return () => {
    hooks.delete(hook);
  };
};

/**
 * Lắng nghe toàn trang: rê chuột hoặc chạm vào link nội bộ => tải trước trang đó.
 * Một listener duy nhất, không cần gắn vào từng link.
 */
export const installLinkPreload = () => {
  if (typeof document === "undefined") return () => undefined;
  const seen = new Set<string>();
  let timer: number | undefined;

  const handle = (e: Event) => {
    const el = (e.target as Element | null)?.closest?.("a[href]");
    const href = el?.getAttribute("href");
    if (!href || !href.startsWith("/") || href.startsWith("//")) return;
    if (el?.getAttribute("target") === "_blank") return;
    window.clearTimeout(timer);
    // chờ 80ms: lướt chuột ngang qua nhiều link thì không tải
    timer = window.setTimeout(
      () => {
        if (!seen.has(href)) {
          seen.add(href);
          void preloadPath(href);
        }
        hooks.forEach((h) => h(href.split(/[?#]/)[0]));
      },
      e.type === "touchstart" ? 0 : 80
    );
  };

  document.addEventListener("mouseover", handle, { passive: true });
  document.addEventListener("touchstart", handle, { passive: true });
  document.addEventListener("focusin", handle, { passive: true });
  return () => {
    window.clearTimeout(timer);
    document.removeEventListener("mouseover", handle);
    document.removeEventListener("touchstart", handle);
    document.removeEventListener("focusin", handle);
  };
};
