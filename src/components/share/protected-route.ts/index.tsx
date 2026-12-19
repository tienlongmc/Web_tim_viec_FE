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
 * - Chưa đăng nhập: chuyển /login?callback=<đường dẫn hiện tại>
 * - Sai vai trò: trang "không có quyền"
 */
const ProtectedRoute = ({ children, roles = ["admin", "employer"] }: IProps) => {
  const isAuthenticated = useAppSelector((state) => state.account.isAuthenticated);
  const isLoading = useAppSelector((state) => state.account.isLoading);
  const role = useAppSelector((state) => state.account.user.role);
  const location = useLocation();

  if (isLoading) return <Loading />;

  if (!isAuthenticated) {
    const callback = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?callback=${callback}`} replace />;
  }

  if (roles.length && !roles.includes(getAppRole(role))) return <NotPermitted />;

  return <>{children}</>;
};

export default ProtectedRoute;
