import { useEffect } from "react";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { App as AntApp } from "antd";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { fetchAccount, setLogoutAction } from "./redux/slice/accountSlide";
import { loadSavedJobIds, resetSavedJobs } from "./redux/slice/savedJobSlice";
import { ensureCaps } from "./config/backend";
import { clearUserQueries, queryClient } from "./config/query-client";
import { jobDetailQuery } from "./config/queries";
import { idFromSlug } from "./config/format";
import { installLinkPreload, onLinkIntent, preloadPath } from "./motion/preload";
import { routes } from "./routes";

// Tạo router 1 lần (ngoài component) để không dựng lại mỗi lần render
const router = createBrowserRouter(routes, {
  // Bật sẵn các hành vi của React Router v7 không ảnh hưởng tới app (không dùng loader / action / fetcher)
  // để việc nâng lên v7 sau này nhẹ nhàng. Chưa bật v7_startTransition: giữ nguyên cách cập nhật đã kiểm thử.
  future: {
    v7_relativeSplatPath: true,
    v7_fetcherPersist: true,
    v7_normalizeFormMethod: true,
    v7_partialHydration: true,
    v7_skipActionErrorRevalidation: true,
  },
});

// Dò backend là bản cũ hay mới ngay từ đầu (song song với việc tải code) để truy vấn đầu tiên không phải chờ
void ensureCaps();

// Tải ngay chunk của trang đang mở (song song với việc dựng khung) thay vì chờ React render tới
if (typeof window !== "undefined") void preloadPath(window.location.pathname);

export default function App() {
  const dispatch = useAppDispatch();
  const { message } = AntApp.useApp();
  const isAuthenticated = useAppSelector((s) => s.account.isAuthenticated);
  const userId = useAppSelector((s) => s.account.user._id);

  // Khôi phục phiên khi mở app (cookie refresh httpOnly)
  useEffect(() => {
    dispatch(fetchAccount());
  }, [dispatch]);

  // Phiên hết hạn (interceptor phát sự kiện) => đăng xuất 1 lần, về trang đăng nhập
  useEffect(() => {
    const onExpired = (e: Event) => {
      dispatch(setLogoutAction({}));
      const msg = (e as CustomEvent<{ message?: string }>).detail?.message;
      if (msg) message.warning(msg);
      const path = window.location.pathname + window.location.search;
      if (!path.startsWith("/login")) router.navigate(`/login?callback=${encodeURIComponent(path)}`);
    };
    window.addEventListener("auth:expired", onExpired);
    return () => window.removeEventListener("auth:expired", onExpired);
  }, [dispatch, message]);

  // Dữ liệu riêng của tài khoản: nạp khi đăng nhập, xóa sạch khi đăng xuất
  useEffect(() => {
    if (isAuthenticated && userId) dispatch(loadSavedJobIds(userId));
    else {
      dispatch(resetSavedJobs());
      clearUserQueries();
    }
  }, [isAuthenticated, userId, dispatch]);

  // Rê chuột / chạm vào link: tải trước code trang đó; link việc làm thì tải trước cả dữ liệu
  useEffect(() => {
    const stopPreload = installLinkPreload();
    const stopIntent = onLinkIntent((pathname) => {
      const m = pathname.match(/^\/viec-lam\/([^/]+)$/);
      const id = m ? idFromSlug(m[1]) : null;
      if (id) void queryClient.prefetchQuery(jobDetailQuery(id));
    });
    return () => {
      stopPreload();
      stopIntent();
    };
  }, []);

  return <RouterProvider router={router} />;
}
