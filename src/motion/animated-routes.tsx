import { Component, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ErrorInfo, ReactNode } from "react";
import { useLocation, useNavigationType, useRoutes } from "react-router-dom";
import type { Location, RouteObject } from "react-router-dom";
import { Button } from "antd";
import Result from "@/components/share/lazy-result";
import { getEngine } from "./index";
import { preloadPath } from "./preload";

/**
 * Chuyển trang có hiệu ứng (GSAP):
 *   1. Người dùng bấm link => URL đổi ngay, nhưng trang CŨ vẫn được vẽ với location cũ
 *      (useRoutes(routes, location cũ)) và mờ dần trong ~0,18s.
 *      Cùng lúc đó chunk của trang mới được tải trước.
 *   2. Đổi sang trang mới, cuộn lên đầu (hoặc khôi phục vị trí cũ khi bấm Back), hiện dần ~0,32s.
 * Chỉ đổi query (?q=, ?page=) trên cùng trang thì không chạy hiệu ứng trang.
 * Engine GSAP chưa nạp hoặc người dùng bật "giảm chuyển động" => đổi trang tức thì.
 */

const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

// ----- nhớ vị trí cuộn theo từng mục lịch sử -----
const scrollMemory = new Map<string, number>();
let cancelRestore: (() => void) | null = null;

const restoreScroll = (y: number) => {
  cancelRestore?.();
  let timer: number | undefined;
  let tries = 0;
  const stop = () => {
    window.clearTimeout(timer);
    window.removeEventListener("wheel", stop);
    window.removeEventListener("touchstart", stop);
    cancelRestore = null;
  };
  const tick = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    // chờ nội dung (danh sách) tải xong đủ cao, tối đa ~2 giây
    if (max >= y || tries++ >= 40) {
      window.scrollTo(0, Math.max(0, Math.min(y, max)));
      stop();
      return;
    }
    timer = window.setTimeout(tick, 50);
  };
  // người dùng tự cuộn thì thôi không kéo lại
  window.addEventListener("wheel", stop, { passive: true, once: true });
  window.addEventListener("touchstart", stop, { passive: true, once: true });
  cancelRestore = stop;
  tick();
};

// ----- lỗi khi vẽ 1 trang: giữ nguyên header/footer -----
class PageErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[page]", error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <Result
        status="500"
        title="Đã có lỗi xảy ra"
        subTitle="Trang này gặp sự cố khi hiển thị. Vui lòng tải lại hoặc quay về trang chủ."
        extra={[
          <Button key="reload" type="primary" onClick={() => window.location.reload()}>
            Tải lại trang
          </Button>,
          <Button key="home" onClick={() => (window.location.href = "/")}>
            Về trang chủ
          </Button>,
        ]}
      />
    );
  }
}

interface IProps {
  routes: RouteObject[];
  /** Gọi sau khi đã đổi sang trang mới (để chuyển focus, đóng menu...) */
  onSwap?: (location: Location) => void;
}

const AnimatedRoutes = ({ routes, onSwap }: IProps) => {
  const location = useLocation();
  const navType = useNavigationType();
  const [shown, setShown] = useState(location);
  const [first, setFirst] = useState(true);
  const [busy, setBusy] = useState(false);
  const elRef = useRef<HTMLDivElement>(null);
  const latest = useRef({ location, navType, onSwap });
  latest.current = { location, navType, onSwap };

  const samePage = location.pathname === shown.pathname;
  // Cùng trang (chỉ đổi query): dùng location mới ngay. Khác trang: giữ location cũ tới khi mờ xong.
  const element = useRoutes(routes, samePage ? location : shown);

  /** key lịch sử của trang đang hiển thị (đổi cả khi chỉ đổi query) - dùng để nhớ vị trí cuộn */
  const displayedKey = useRef(location.key);
  if (samePage) displayedKey.current = location.key;
  /** key của trang đang mờ đi (để biết khi nào việc chuyển trang bị hủy giữa chừng) */
  const exitingKey = useRef<string | null>(null);

  useEffect(() => {
    if ("scrollRestoration" in window.history) window.history.scrollRestoration = "manual";
  }, []);

  // Bước 1: rời trang cũ
  useLayoutEffect(() => {
    const el = elRef.current;
    const engine = getEngine();
    if (samePage) {
      // đang mờ dở thì người dùng quay lại đúng trang này => hiện lại
      if (exitingKey.current === shown.key && el && engine) engine.pageReset(el);
      exitingKey.current = null;
      setBusy(false);
      return;
    }
    let cancelled = false;
    exitingKey.current = shown.key;
    scrollMemory.set(displayedKey.current, window.scrollY);
    const animate = !!el && !!engine && !engine.reducedMotion();
    const exit = animate ? engine.pageExit(el) : Promise.resolve();
    // tải chunk trang mới trong lúc trang cũ mờ đi; mạng chậm thì không chờ quá 400ms
    const ready = Promise.race([preloadPath(location.pathname), wait(400)]);
    // chờ lâu hơn 150ms mới hiện thanh tiến trình (đa số lần chuyển trang không cần)
    const busyTimer = window.setTimeout(() => !cancelled && setBusy(true), 150);
    Promise.all([exit, ready]).then(() => {
      if (cancelled) return;
      setFirst(false);
      setShown(latest.current.location);
    });
    return () => {
      cancelled = true;
      window.clearTimeout(busyTimer);
      if (el && engine) engine.gsap.killTweensOf(el);
    };
  }, [location.pathname, shown.pathname, shown.key, samePage]);

  // Bước 2: vào trang mới
  const enteredFor = useRef(shown.key);
  useLayoutEffect(() => {
    if (enteredFor.current === shown.key) return;
    enteredFor.current = shown.key;
    const { navType: type, onSwap: cb } = latest.current;
    const saved = scrollMemory.get(shown.key);
    cancelRestore?.();
    if (type === "POP" && saved) restoreScroll(saved);
    else window.scrollTo(0, 0);
    const el = elRef.current;
    const engine = getEngine();
    if (el && engine && !engine.reducedMotion()) engine.pageEnter(el);
    else if (el) el.removeAttribute("style");
    cb?.(shown);
  }, [shown]);

  return (
    <>
      <div className={busy ? "route-progress is-active" : "route-progress"} aria-hidden />
      <div
        ref={elRef}
        className={first ? "page-transition is-first" : "page-transition"}
        onAnimationEnd={(e) => e.target === e.currentTarget && setFirst(false)}
      >
        <PageErrorBoundary key={shown.pathname}>{element}</PageErrorBoundary>
      </div>
    </>
  );
};

export default AnimatedRoutes;
