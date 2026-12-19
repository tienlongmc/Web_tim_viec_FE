import { useEffect, useMemo, useState } from "react";
import {
  ApiOutlined,
  AppstoreOutlined,
  BankOutlined,
  ExceptionOutlined,
  FileTextOutlined,
  MenuFoldOutlined,
  MenuOutlined,
  MenuUnfoldOutlined,
  ScheduleOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { App, Avatar, Button, Drawer, Dropdown, Layout, Menu, Space } from "antd";
import type { MenuProps } from "antd";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { callLogout } from "config/api";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { setLogoutAction } from "@/redux/slice/accountSlide";
import { ALL_PERMISSIONS } from "@/config/permissions";
import { BRAND } from "@/config/brand";
import { backendFileUrl } from "@/config/env";
import { useIsCompact } from "@/hooks/use-media-query";
import Seo from "@/components/share/seo";

const { Content, Sider, Header } = Layout;

type Perm = { apiPath: string; method: string };

/**
 * Khung trang quản trị (admin + nhà tuyển dụng).
 *  - Máy tính: menu cố định bên trái, thu gọn được
 *  - Máy tính bảng / điện thoại: menu nằm trong ngăn kéo, mở bằng nút ở thanh trên
 * Mục menu hiện theo quyền (permission) của tài khoản.
 */
const LayoutAdmin = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { message } = App.useApp();
  const isCompact = useIsCompact();
  const user = useAppSelector((s) => s.account.user);
  const permissions = user.permissions;
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);

  // đổi trang thì đóng ngăn kéo menu
  useEffect(() => setDrawer(false), [location.pathname]);

  const menuItems = useMemo<MenuProps["items"]>(() => {
    const can = (p: Perm) => permissions?.some((item) => item.apiPath === p.apiPath && item.method === p.method);
    const entries = [
      { show: true, to: "/admin", label: "Tổng quan", icon: <AppstoreOutlined /> },
      { show: can(ALL_PERMISSIONS.JOBS.GET_PAGINATE), to: "/admin/job", label: "Tin tuyển dụng", icon: <ScheduleOutlined /> },
      { show: can(ALL_PERMISSIONS.RESUMES.GET_PAGINATE), to: "/admin/resume", label: "Hồ sơ ứng tuyển", icon: <FileTextOutlined /> },
      { show: can(ALL_PERMISSIONS.COMPANIES.GET_PAGINATE), to: "/admin/company", label: "Công ty", icon: <BankOutlined /> },
      { show: can(ALL_PERMISSIONS.USERS.GET_PAGINATE), to: "/admin/user", label: "Người dùng", icon: <UserOutlined /> },
      { show: can(ALL_PERMISSIONS.ROLES.GET_PAGINATE), to: "/admin/role", label: "Vai trò", icon: <ExceptionOutlined /> },
      { show: can(ALL_PERMISSIONS.PERMISSIONS.GET_PAGINATE), to: "/admin/permission", label: "Quyền hạn", icon: <ApiOutlined /> },
    ];
    return entries.filter((e) => e.show).map((e) => ({ key: e.to, icon: e.icon, label: <Link to={e.to}>{e.label}</Link> }));
  }, [permissions]);

  // mục đang chọn: khớp đường dẫn dài nhất (/admin/job/upsert => /admin/job)
  const selected = useMemo(() => {
    const keys = (menuItems ?? []).map((i) => String(i?.key));
    return keys.filter((k) => location.pathname === k || location.pathname.startsWith(`${k}/`)).sort((a, b) => b.length - a.length)[0] ?? "/admin";
  }, [menuItems, location.pathname]);

  const handleLogout = async () => {
    await callLogout(); // dù BE lỗi vẫn xóa phiên phía FE
    dispatch(setLogoutAction({ manual: true }));
    message.success("Đã đăng xuất");
    navigate("/");
  };

  const accountMenu: MenuProps["items"] = [
    { key: "home", label: <Link to="/">Về trang tìm việc</Link> },
    { key: "profile", label: <Link to="/ho-so">Hồ sơ của tôi</Link> },
    { type: "divider" },
    { key: "logout", label: "Đăng xuất", onClick: handleLogout },
  ];

  const menu = <Menu selectedKeys={[selected]} mode="inline" items={menuItems} style={{ borderInlineEnd: 0 }} />;
  const brand = (
    <Link to="/" className="admin-brand" title="Về trang tìm việc">
      <img src={BRAND.logo} alt="" width={28} height={28} />
      {(!collapsed || isCompact) && <span>{BRAND.name}</span>}
    </Link>
  );

  return (
    <Layout style={{ minHeight: "100vh" }} className="layout-admin">
      <Seo title="Quản trị" noindex />
      {!isCompact && (
        <Sider theme="light" collapsible collapsed={collapsed} onCollapse={setCollapsed} trigger={null} width={232}>
          {brand}
          {menu}
        </Sider>
      )}
      <Layout>
        <Header className="admin-header">
          <Button
            type="text"
            aria-label={isCompact ? "Mở menu" : collapsed ? "Mở rộng menu" : "Thu gọn menu"}
            icon={isCompact ? <MenuOutlined /> : collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => (isCompact ? setDrawer(true) : setCollapsed((c) => !c))}
            style={{ width: 44, height: 44 }}
          />
          <span className="admin-header__role">{user.role?.name}</span>
          <Dropdown menu={{ items: accountMenu }} trigger={["click"]} placement="bottomRight">
            <Space style={{ cursor: "pointer" }} role="button" tabIndex={0} aria-label="Tài khoản">
              <span className="admin-header__name">{user.name}</span>
              <Avatar src={backendFileUrl("avatar", user.avatar) || undefined} style={{ background: "var(--brand)" }}>
                {user.name?.slice(0, 1)?.toUpperCase()}
              </Avatar>
            </Space>
          </Dropdown>
        </Header>
        <Content className="admin-content">
          <Outlet />
        </Content>
      </Layout>
      <Drawer placement="left" open={isCompact && drawer} onClose={() => setDrawer(false)} width="min(280px, 84vw)" title={brand} styles={{ body: { padding: 0 } }}>
        {menu}
      </Drawer>
    </Layout>
  );
};

export default LayoutAdmin;
