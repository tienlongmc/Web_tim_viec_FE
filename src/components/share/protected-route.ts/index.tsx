import { useEffect, useRef } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAppSelector } from "@/redux/hooks";
import NotPermitted from "./not-permitted";
import Loading from "../loading";
import { AppRole, getAppRole } from "@/config/roles";

interface IProps {
  children: React.ReactNode;
  /** Vai trò được phép; bỏ trống = mọi tài khoản đã đăng nhập. Mặc định cho /admin: admin + employer */
  roles?: AppRole[];
}

/**
 * Bảo vệ route theo đăng nhập + vai trò.
 * - Đang khôi phục phiên: hiện Loading (luôn kết thúc, xem accountSlide.fetchAccount)
 * - Chưa đăng nhập / hết phiên: chuyển /login?callback=<đường dẫn hiện tại>
 * - Vừa tự bấm "Đăng xuất" ngay trên trang này: không chuyển sang trang đăng nhập
 *   (nơi gọi đăng xuất đã đưa người dùng về trang chủ)
 * - Sai vai trò: trang "không có quyền"
 */
const ProtectedRoute = ({ children, roles = ["admin", "employer"] }: IProps) => {
  const isAuthenticated = useAppSelector((state) => state.account.isAuthenticated);
  const isLoading = useAppSelector((state) => state.account.isLoading);
  const manualLogout = useAppSelector((state) => state.account.manualLogout);
  const role = useAppSelector((state) => state.account.user.role);
  const location = useLocation();

  // mục lịch sử (location.key) mà tại đó trang đã hiện nội dung cho người đăng nhập
  const shownAt = useRef<string | null>(null);
  useEffect(() => {
    if (isAuthenticated) shownAt.current = location.key;
  }, [isAuthenticated, location.key]);

  if (isLoading) return <Loading />;

  if (!isAuthenticated) {
    // Đang đứng đúng ở trang vừa bấm "Đăng xuất": việc chuyển về trang chủ đang diễn ra, không chen ngang.
    // Đi tới bất kỳ địa chỉ nào khác (location.key đổi) thì lại xử lý như khách bình thường.
    if (manualLogout && shownAt.current === location.key) return null;
    const callback = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?callback=${callback}`} replace />;
  }

  if (roles.length && !roles.includes(getAppRole(role))) return <NotPermitted />;

  return <>{children}</>;
};

export default ProtectedRoute;
