import { Link, useLocation } from "react-router-dom";
import { FileDoneOutlined, HeartOutlined, HomeOutlined, SearchOutlined, UserOutlined } from "@ant-design/icons";
import { useAppSelector } from "@/redux/hooks";

/**
 * Thanh điều hướng dưới đáy cho điện thoại (ẩn từ 768px trở lên bằng CSS).
 * Vùng chạm tối thiểu 48px, chừa khoảng an toàn cho máy có tai thỏ / thanh home.
 */
const MobileTabBar = () => {
  const { pathname } = useLocation();
  const isAuthenticated = useAppSelector((s) => s.account.isAuthenticated);

  const tabs = [
    { to: "/", label: "Trang chủ", icon: <HomeOutlined />, match: (p: string) => p === "/" },
    { to: "/viec-lam", label: "Việc làm", icon: <SearchOutlined />, match: (p: string) => p.startsWith("/viec-lam") || p.startsWith("/cong-ty") },
    { to: "/viec-da-luu", label: "Đã lưu", icon: <HeartOutlined />, match: (p: string) => p.startsWith("/viec-da-luu") },
    { to: "/viec-da-ung-tuyen", label: "Ứng tuyển", icon: <FileDoneOutlined />, match: (p: string) => p.startsWith("/viec-da-ung-tuyen") },
    {
      to: isAuthenticated ? "/ho-so" : "/login",
      label: isAuthenticated ? "Tài khoản" : "Đăng nhập",
      icon: <UserOutlined />,
      match: (p: string) => p.startsWith("/ho-so"),
    },
  ];
  const active = tabs.findIndex((t) => t.match(pathname));

  return (
    <nav className="tab-bar" aria-label="Điều hướng nhanh" style={{ ["--tabs" as string]: tabs.length }}>
      {/* Vạch chỉ tab đang chọn: trượt bằng CSS transform (không cần JS) */}
      <span
        className="tab-bar__indicator"
        aria-hidden
        style={{ opacity: active < 0 ? 0 : 1, transform: `translateX(${Math.max(active, 0) * 100}%)` }}
      />
      {tabs.map((t, i) => (
        <Link key={t.label} to={t.to} className={i === active ? "tab-bar__item is-active" : "tab-bar__item"} aria-current={i === active ? "page" : undefined}>
          <span className="tab-bar__icon">{t.icon}</span>
          <span className="tab-bar__label">{t.label}</span>
        </Link>
      ))}
    </nav>
  );
};

export default MobileTabBar;
