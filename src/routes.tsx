import { lazy, Suspense } from "react";
import type { ComponentType, LazyExoticComponent } from "react";
import { Navigate, useParams, useSearchParams } from "react-router-dom";
import type { RouteObject } from "react-router-dom";
import Loading from "components/share/loading";
import RouteError from "components/share/route-error";
import ProtectedRoute from "components/share/protected-route.ts";
import LayoutClient from "components/client/layout.client";
import { convertSlug } from "./config/utils";
import { registerRoutes } from "./motion/preload";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Preloadable<T extends ComponentType<any>> = LazyExoticComponent<T> & { preload: () => Promise<unknown> };

/**
 * Tải code của trang theo nhu cầu (mỗi trang 1 chunk).
 *  - preload(): tải trước khi người dùng rê chuột vào link / trong lúc chuyển trang
 *  - chunk cũ bị xóa sau khi deploy bản mới => tải lại trang 1 lần thay vì màn hình trắng
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const lazyPage = <T extends ComponentType<any>>(factory: () => Promise<{ default: T }>): Preloadable<T> => {
  let promise: Promise<{ default: T }> | null = null;
  const load = () => {
    if (!promise) {
      promise = factory().catch((err) => {
        promise = null;
        throw err;
      });
    }
    return promise;
  };
  const Page = lazy(async () => {
    try {
      const mod = await load();
      sessionStorage.removeItem("chunk-reload");
      return mod;
    } catch (err) {
      if (!sessionStorage.getItem("chunk-reload")) {
        sessionStorage.setItem("chunk-reload", "1");
        window.location.reload();
      }
      throw err;
    }
  }) as Preloadable<T>;
  Page.preload = load;
  return Page;
};

// Trang công khai
const HomePage = lazyPage(() => import("./pages/home"));
const JobSearchPage = lazyPage(() => import("./pages/job"));
const JobDetailPage = lazyPage(() => import("./pages/job/detail"));
const CompanyListPage = lazyPage(() => import("./pages/company"));
const CompanyDetailPage = lazyPage(() => import("./pages/company/detail"));
const StaticPage = lazyPage(() => import("./pages/static"));
// Ứng viên
const SavedJobsPage = lazyPage(() => import("./pages/candidate/saved-jobs"));
const AppliedJobsPage = lazyPage(() => import("./pages/candidate/applied-jobs"));
const ProfilePage = lazyPage(() => import("./pages/candidate/profile"));
// Chat / video (Stream SDK nặng => chunk riêng)
const ChatPage = lazyPage(() => import("./pages/home/ChatPage"));
const ListChat = lazyPage(() => import("./pages/home/ListChat"));
const CallPage = lazyPage(() => import("./pages/CallPage"));
// Xác thực
const LoginPage = lazyPage(() => import("./pages/auth/login"));
const RegisterPage = lazyPage(() => import("./pages/auth/register"));
const VerifyPage = lazyPage(() => import("./pages/auth/verify/[id]/page"));
const AuthCallbackPage = lazyPage(() => import("./pages/auth/callback"));
const ForgotPasswordPage = lazyPage(() => import("./pages/auth/forgot-password"));
// Quản trị
const LayoutAdmin = lazyPage(() => import("./components/admin/layout.admin"));
const DashboardPage = lazyPage(() => import("./pages/admin/dashboard"));
const CompanyPage = lazyPage(() => import("./pages/admin/company"));
const UserPage = lazyPage(() => import("./pages/admin/user"));
const JobPage = lazyPage(() => import("./pages/admin/job"));
const ViewUpsertJob = lazyPage(() => import("./components/admin/job/upsert.job"));
const ResumePage = lazyPage(() => import("./pages/admin/resume"));
const PermissionPage = lazyPage(() => import("./pages/admin/permission"));
const RolePage = lazyPage(() => import("./pages/admin/role"));

const page = (el: JSX.Element) => <Suspense fallback={<Loading />}>{el}</Suspense>;
/** Cần đăng nhập (mọi vai trò) */
const member = (el: JSX.Element) => page(<ProtectedRoute roles={[]}>{el}</ProtectedRoute>);
/** Chỉ admin + nhà tuyển dụng */
const staff = (el: JSX.Element) => page(<ProtectedRoute roles={["admin", "employer"]}>{el}</ProtectedRoute>);
const pre = (C: { preload: () => Promise<unknown> }) => ({ preload: C.preload });

/** Đường dẫn cũ (/job/slug?id=..., /company/slug?id=...) => URL mới có slug */
const LegacyDetailRedirect = ({ base }: { base: "/viec-lam" | "/cong-ty" }) => {
  const { id: slug } = useParams();
  const [sp] = useSearchParams();
  const id = sp.get("id");
  if (!id) return <Navigate to={base} replace />;
  return <Navigate to={`${base}/${convertSlug(slug || "chi-tiet")}-${id}`} replace />;
};

/**
 * Các trang trong khung công khai (header + footer). Được vẽ bằng useRoutes trong
 * LayoutClient để có hiệu ứng chuyển trang (xem motion/animated-routes.tsx).
 */
export const clientRoutes: RouteObject[] = [
  { index: true, element: page(<HomePage />), handle: pre(HomePage) },
  { path: "viec-lam", element: page(<JobSearchPage />), handle: pre(JobSearchPage) },
  { path: "viec-lam/:slug", element: page(<JobDetailPage />), handle: pre(JobDetailPage) },
  { path: "cong-ty", element: page(<CompanyListPage />), handle: pre(CompanyListPage) },
  { path: "cong-ty/:slug", element: page(<CompanyDetailPage />), handle: pre(CompanyDetailPage) },
  { path: "viec-da-luu", element: member(<SavedJobsPage />), handle: pre(SavedJobsPage) },
  { path: "viec-da-ung-tuyen", element: member(<AppliedJobsPage />), handle: pre(AppliedJobsPage) },
  { path: "ho-so", element: member(<ProfilePage />), handle: pre(ProfilePage) },
  { path: "chat/:id", element: member(<ChatPage />) },
  { path: "listchat", element: member(<ListChat />) },
  { path: "call/:channelId", element: member(<CallPage />) },
  { path: "gioi-thieu", element: page(<StaticPage kind="about" />), handle: pre(StaticPage) },
  { path: "lien-he", element: page(<StaticPage kind="contact" />), handle: pre(StaticPage) },
  { path: "dieu-khoan", element: page(<StaticPage kind="terms" />), handle: pre(StaticPage) },
  { path: "chinh-sach-bao-mat", element: page(<StaticPage kind="privacy" />), handle: pre(StaticPage) },
  // tương thích link cũ
  { path: "job", element: <Navigate to="/viec-lam" replace /> },
  { path: "job/:id", element: <LegacyDetailRedirect base="/viec-lam" /> },
  { path: "company", element: <Navigate to="/cong-ty" replace /> },
  { path: "company/:id", element: <LegacyDetailRedirect base="/cong-ty" /> },
  { path: "*", element: page(<StaticPage kind="404" />) },
];

export const routes: RouteObject[] = [
  {
    path: "/admin",
    element: staff(<LayoutAdmin />),
    errorElement: <RouteError />,
    handle: pre(LayoutAdmin),
    children: [
      { index: true, element: page(<DashboardPage />), handle: pre(DashboardPage) },
      { path: "company", element: page(<CompanyPage />), handle: pre(CompanyPage) },
      { path: "user", element: page(<UserPage />), handle: pre(UserPage) },
      {
        path: "job",
        children: [
          { index: true, element: page(<JobPage />), handle: pre(JobPage) },
          { path: "upsert", element: page(<ViewUpsertJob />), handle: pre(ViewUpsertJob) },
        ],
      },
      { path: "resume", element: page(<ResumePage />), handle: pre(ResumePage) },
      { path: "permission", element: page(<PermissionPage />), handle: pre(PermissionPage) },
      { path: "role", element: page(<RolePage />), handle: pre(RolePage) },
    ],
  },
  { path: "/login", element: page(<LoginPage />), errorElement: <RouteError />, handle: pre(LoginPage) },
  { path: "/register", element: page(<RegisterPage />), errorElement: <RouteError />, handle: pre(RegisterPage) },
  { path: "/quen-mat-khau", element: page(<ForgotPasswordPage />), errorElement: <RouteError />, handle: pre(ForgotPasswordPage) },
  { path: "/auth/verify/:id", element: page(<VerifyPage />), errorElement: <RouteError /> },
  { path: "/auth/callback", element: page(<AuthCallbackPage />), errorElement: <RouteError /> },
  { path: "/auth/login", element: <Navigate to="/login" replace /> },
  // Mọi đường dẫn còn lại: khung công khai, trang con do LayoutClient tự khớp
  { path: "/*", element: <LayoutClient routes={clientRoutes} />, errorElement: <RouteError /> },
];

registerRoutes(clientRoutes, routes);
