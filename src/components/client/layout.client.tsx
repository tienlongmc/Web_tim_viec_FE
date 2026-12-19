import { useCallback, useRef } from "react";
import { useLocation } from "react-router-dom";
import type { RouteObject } from "react-router-dom";
import AnimatedRoutes from "@/motion/animated-routes";
import Header from "./header.client";
import Footer from "./footer.client";
import MobileTabBar from "./mobile-tab-bar";

/** Trang có thanh hành động riêng ở đáy (chi tiết việc) hoặc cần toàn màn hình (chat, gọi video) */
const HIDE_TAB_BAR = [/^\/viec-lam\/.+/, /^\/chat\//, /^\/call\//];

/** Khung trang công khai: header + nội dung (có hiệu ứng chuyển trang) + footer + thanh tab mobile */
const LayoutClient = ({ routes }: { routes: RouteObject[] }) => {
  const { pathname } = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const showTabBar = !HIDE_TAB_BAR.some((r) => r.test(pathname));

  // Sau khi đổi trang: đưa focus về vùng nội dung để trình đọc màn hình / bàn phím bắt đầu từ đầu trang
  const onSwap = useCallback(() => {
    mainRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className={showTabBar ? "layout-app has-tab-bar" : "layout-app"}>
      <a href="#main" className="skip-link">
        Bỏ qua tới nội dung chính
      </a>
      <Header />
      <main id="main" ref={mainRef} tabIndex={-1} className="site-main">
        <AnimatedRoutes routes={routes} onSwap={onSwap} />
      </main>
      <Footer />
      {showTabBar && <MobileTabBar />}
    </div>
  );
};

export default LayoutClient;
