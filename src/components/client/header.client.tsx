import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { App, Avatar, Button } from "antd";
import type { MenuProps } from "antd";
import { DownOutlined, MenuOutlined, UserOutlined } from "@ant-design/icons";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { callLogout } from "@/config/api";
import { setLogoutAction } from "@/redux/slice/accountSlide";
import { BRAND } from "@/config/brand";
import { canAccessAdmin } from "@/config/roles";
import { backendFileUrl, ENV } from "@/config/env";
import { Fx } from "@/motion";

// Menu tài khoản và menu trượt chỉ dùng khi đã đăng nhập / bấm mở: tải lười cho nhẹ gói đầu
const Dropdown = lazy(() => import("antd/es/dropdown"));
const Drawer = lazy(() => import("antd/es/drawer"));

const NAV = [
  { to: "/viec-lam", label: "Việc làm" },
  { to: "/cong-ty", label: "Công ty" },
];

const Header = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const { message } = App.useApp();
  const isAuthenticated = useAppSelector((s) => s.account.isAuthenticated);
  const isLoading = useAppSelector((s) => s.account.isLoading);
  const user = useAppSelector((s) => s.account.user);
  const [open, setOpen] = useState(false);
  // Drawer chỉ được tải và dựng từ lần đầu người dùng bấm mở menu
  const [drawerUsed, setDrawerUsed] = useState(false);
  const openDrawer = () => {
    setDrawerUsed(true);
    setOpen(true);
  };
  const [scrolled, setScrolled] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const isStaff = isAuthenticated && canAccessAdmin(user.role);
  const here = location.pathname + location.search;
  const loginHref = here === "/" ? "/login" : `/login?callback=${encodeURIComponent(here)}`;

  // đổ bóng khi đã cuộn (1 listener thụ động, chỉ đổi state khi vượt ngưỡng)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // đổi trang thì đóng menu mobile
  useEffect(() => setOpen(false), [location.pathname]);

  const handleLogout = async () => {
    await callLogout(); // dù BE lỗi vẫn xóa phiên phía FE
    dispatch(setLogoutAction({ manual: true }));
    message.success("Đã đăng xuất");
    setOpen(false);
    navigate("/");
  };

  const accountLinks = [
    { to: "/ho-so", label: "Hồ sơ của tôi" },
    { to: "/viec-da-luu", label: "Việc đã lưu" },
    { to: "/viec-da-ung-tuyen", label: "Việc đã ứng tuyển" },
    ...(ENV.STREAM_KEY ? [{ to: "/listchat", label: "Tin nhắn" }] : []),
    ...(isStaff ? [{ to: "/admin", label: "Trang quản trị" }] : []),
  ];

  const dropdown: MenuProps["items"] = [
    ...accountLinks.map((l) => ({ key: l.to, label: <Link to={l.to}>{l.label}</Link> })),
    { type: "divider" as const },
    { key: "logout", label: "Đăng xuất", onClick: handleLogout },
  ];

  const avatar = (
    <Avatar size="small" src={backendFileUrl("avatar", user.avatar) || undefined} style={{ background: "var(--brand)" }}>
      {user?.name?.trim()?.slice(0, 1)?.toUpperCase() || <UserOutlined />}
    </Avatar>
  );

  const accountButton = (
    <Button type="text" className="hide-mobile site-header__account" aria-label="Tài khoản">
      {avatar}
      <span className="site-header__name">{user.name}</span>
      <DownOutlined style={{ fontSize: 10 }} />
    </Button>
  );

  return (
    <header ref={headerRef} className={scrolled ? "site-header is-scrolled" : "site-header"}>
      <div className="site-container site-header__inner">
        <Link to="/" className="site-header__brand" aria-label={`${BRAND.name} - Trang chủ`}>
          <img src={BRAND.logo} alt="" width={32} height={32} />
          <span>{BRAND.name}</span>
        </Link>

        <nav className="site-header__nav" aria-label="Điều hướng chính">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to}>
              {n.label}
            </NavLink>
          ))}
          {isAuthenticated && <NavLink to="/viec-da-luu">Việc đã lưu</NavLink>}
          {isAuthenticated && <NavLink to="/viec-da-ung-tuyen">Việc đã ứng tuyển</NavLink>}
        </nav>

        <div className="site-header__actions">
          {isLoading ? (
            // đang khôi phục phiên: chừa chỗ để không nhảy bố cục
            <span className="site-header__placeholder hide-mobile" aria-hidden />
          ) : isAuthenticated ? (
            // Chưa tải xong menu thì vẫn hiện nút tài khoản (bấm lại khi menu đã sẵn sàng)
            <Suspense fallback={accountButton}>
              <Dropdown menu={{ items: dropdown }} trigger={["click"]} placement="bottomRight">
                {accountButton}
              </Dropdown>
            </Suspense>
          ) : (
            <>
              <Link to={loginHref} className="hide-mobile">
                <Button>Đăng nhập</Button>
              </Link>
              <Link to="/register" className="hide-mobile">
                <Button type="primary">Đăng ký</Button>
              </Link>
            </>
          )}
          <Button className="site-header__burger" icon={<MenuOutlined />} aria-label="Mở menu" aria-expanded={open} onClick={openDrawer} />
        </div>
      </div>

      {drawerUsed && (
        <Suspense fallback={null}>
          <Drawer title={BRAND.name} placement="right" open={open} onClose={() => setOpen(false)} width="min(320px, 86vw)">
            <nav ref={drawerRef} className="mobile-nav" aria-label="Menu">
              {isAuthenticated && (
                <div className="mobile-nav__user">
                  {avatar}
                  <div>
                    <b>{user.name}</b>
                    <div className="muted">{user.email}</div>
                  </div>
                </div>
              )}
              <Link to="/">Trang chủ</Link>
              {NAV.map((n) => (
                <Link key={n.to} to={n.to}>
                  {n.label}
                </Link>
              ))}
              {isAuthenticated ? (
                <>
                  {accountLinks.map((l) => (
                    <Link key={l.to} to={l.to}>
                      {l.label}
                    </Link>
                  ))}
                  <Button block style={{ marginTop: 16 }} onClick={handleLogout}>
                    Đăng xuất
                  </Button>
                </>
              ) : (
                <>
                  <Link to={loginHref}>Đăng nhập</Link>
                  <Link to="/register">Đăng ký</Link>
                </>
              )}
            </nav>
            {/* Mục menu trượt vào lần lượt mỗi lần mở */}
            <Fx scope={drawerRef} deps={[open]}>
              {(m) => {
                if (open) m.slideInList("a, .mobile-nav__user, button");
              }}
            </Fx>
          </Drawer>
        </Suspense>
      )}

      {/* Điện thoại: cuộn xuống thì ẩn header, cuộn lên hiện lại */}
      <Fx scope={headerRef}>
        {(m) => {
          if (headerRef.current) m.autoHideOnScroll(headerRef.current);
        }}
      </Fx>
    </header>
  );
};

export default Header;
