import type { ReactElement } from "react";
import { render } from "@testing-library/react";
import { Provider } from "react-redux";
import { HelmetProvider } from "react-helmet-async";
import { QueryClientProvider } from "@tanstack/react-query";
import { App as AntApp, ConfigProvider } from "antd";
import { createMemoryRouter, RouterProvider, useLocation } from "react-router-dom";
import type { RouteObject } from "react-router-dom";
import { makeStore } from "@/redux/store";
import type { RootState } from "@/redux/store";
import { queryClient } from "@/config/query-client";

/** Hiện đường dẫn hiện tại để test kiểm tra việc chuyển trang */
export const LocationProbe = () => {
  const { pathname, search } = useLocation();
  return <div data-testid="location">{pathname + search}</div>;
};

type AccountState = RootState["account"];

/** Trạng thái tài khoản cho test: chưa đăng nhập / ứng viên / nhà tuyển dụng / admin */
export const accountState = (role: "guest" | "candidate" | "employer" | "admin" | "loading"): AccountState => {
  const roleName = { guest: "", loading: "", candidate: "NORMAL_USER", employer: "HR", admin: "SUPER_ADMIN" }[role];
  const loggedIn = role !== "guest" && role !== "loading";
  return {
    isAuthenticated: loggedIn,
    isLoading: role === "loading",
    isRefreshToken: false,
    errorRefreshToken: "",
    activeMenu: "home",
    manualLogout: false,
    user: {
      _id: loggedIn ? "64b0000000000000000000aa" : "",
      email: loggedIn ? "ungvien@example.com" : "",
      name: loggedIn ? "Nguyễn Văn A" : "",
      role: { _id: loggedIn ? "r1" : "", name: roleName },
      age: 25,
      address: "Hà Nội",
      company: role === "employer" ? { _id: "64b0000000000000000000c1", name: "Công ty ABC" } : { _id: "", name: "" },
      permissions: [],
      avatar: "",
      connected: [],
    },
  };
};

interface Options {
  /** URL ban đầu, ví dụ "/viec-lam?q=react" */
  route?: string;
  /** Mẫu đường dẫn của component đang test, ví dụ "/viec-lam/:slug" */
  path?: string;
  account?: AccountState;
  savedIds?: string[];
  routes?: RouteObject[];
}

/** Render 1 trang với đủ Provider như app thật; mọi đường dẫn khác hiện LocationProbe */
export const renderPage = (ui: ReactElement, { route = "/", path = "/", account = accountState("guest"), savedIds = [], routes = [] }: Options = {}) => {
  const store = makeStore({ account, savedJobs: { ids: savedIds, loaded: true } });
  const router = createMemoryRouter(
    [
      {
        path,
        element: (
          <>
            {ui}
            <LocationProbe />
          </>
        ),
      },
      ...routes,
      { path: "*", element: <LocationProbe /> },
    ],
    { initialEntries: [route] }
  );
  const view = render(
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <Provider store={store}>
          <ConfigProvider>
            <AntApp>
              <RouterProvider router={router} />
            </AntApp>
          </ConfigProvider>
        </Provider>
      </QueryClientProvider>
    </HelmetProvider>
  );
  return { ...view, store, router };
};

/** Body thành công theo dạng backend trả */
export const ok = <T,>(data: T, statusCode = 200) => ({ statusCode, message: "ok", data });
export const fail = (statusCode: number, message: string | string[]) => ({ statusCode, message, error: "Error" });

export const page = <T,>(result: T[], total = result.length, current = 1, pageSize = 12) =>
  ok({ meta: { current, pageSize, pages: Math.ceil(total / pageSize), total }, result });

export const makeJob = (n: number, extra: Record<string, unknown> = {}) => ({
  _id: `64b00000000000000000${String(n).padStart(4, "0")}`,
  name: `Việc làm số ${n}`,
  skills: ["REACT.JS"],
  company: { _id: "64b0000000000000000000c1", name: "Công ty ABC", logo: "abc.png" },
  location: "HANOI",
  salary: 15_000_000,
  quantity: 2,
  level: "JUNIOR",
  description: "<p>Mô tả công việc</p>",
  startDate: "2026-01-01T00:00:00.000Z",
  endDate: "2099-12-31T00:00:00.000Z",
  isActive: true,
  updatedAt: "2026-12-01T00:00:00.000Z",
  ...extra,
});
