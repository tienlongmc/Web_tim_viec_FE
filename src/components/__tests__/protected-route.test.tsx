import { act, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/config/api", async (orig) => ({
  ...(await orig<typeof import("@/config/api")>()),
  callFetchAccount: vi.fn(),
}));
vi.mock("@/config/session", () => ({ restoreSession: vi.fn(), establishSession: vi.fn() }));

import { callFetchAccount } from "@/config/api";
import { getAppRole } from "@/config/roles";
import { restoreSession } from "@/config/session";
import { fetchAccount, setLogoutAction } from "@/redux/slice/accountSlide";
import { makeStore } from "@/redux/store";
import ProtectedRoute from "../share/protected-route.ts";
import { accountState, fail, ok, renderPage } from "@/test/utils";

const Secret = () => <div>NỘI DUNG QUẢN TRỊ</div>;

const renderAdmin = (role: Parameters<typeof accountState>[0], roles?: ("admin" | "employer" | "candidate")[]) =>
  renderPage(
    <ProtectedRoute roles={roles}>
      <Secret />
    </ProtectedRoute>,
    { path: "/admin", route: "/admin?tab=1", account: accountState(role) }
  );

describe("ProtectedRoute", () => {
  it("đang khôi phục phiên: hiện trạng thái chờ, chưa hiện nội dung", () => {
    renderAdmin("loading");
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.queryByText("NỘI DUNG QUẢN TRỊ")).not.toBeInTheDocument();
  });

  it("chưa đăng nhập: chuyển tới đăng nhập kèm đường dẫn để quay lại", () => {
    renderAdmin("guest");
    expect(screen.getByTestId("location")).toHaveTextContent(`/login?callback=${encodeURIComponent("/admin?tab=1")}`);
  });

  it("ứng viên vào khu quản trị: báo không có quyền", async () => {
    renderAdmin("candidate");
    expect(await screen.findByText("Không có quyền truy cập", {}, { timeout: 10000 })).toBeInTheDocument();
    expect(screen.queryByText("NỘI DUNG QUẢN TRỊ")).not.toBeInTheDocument();
  });

  it("admin và nhà tuyển dụng vào được khu quản trị", () => {
    renderAdmin("admin");
    expect(screen.getByText("NỘI DUNG QUẢN TRỊ")).toBeInTheDocument();
  });

  it("nhà tuyển dụng vào được, nhưng trang chỉ dành cho admin thì không", async () => {
    const { unmount } = renderAdmin("employer");
    expect(screen.getByText("NỘI DUNG QUẢN TRỊ")).toBeInTheDocument();
    unmount();
    renderAdmin("employer", ["admin"]);
    expect(await screen.findByText("Không có quyền truy cập", {}, { timeout: 10000 })).toBeInTheDocument();
  });

  it("roles rỗng = mọi tài khoản đã đăng nhập (trang hồ sơ, việc đã lưu)", () => {
    renderAdmin("candidate", []);
    expect(screen.getByText("NỘI DUNG QUẢN TRỊ")).toBeInTheDocument();
  });

  it("hết phiên khi đang xem trang: chuyển tới đăng nhập kèm đường dẫn để quay lại", async () => {
    const { store } = renderAdmin("admin");
    expect(screen.getByText("NỘI DUNG QUẢN TRỊ")).toBeInTheDocument();
    act(() => {
      store.dispatch(setLogoutAction({}));
    });
    await waitFor(() => expect(screen.getByTestId("location")).toHaveTextContent(`/login?callback=${encodeURIComponent("/admin?tab=1")}`));
  });

  it('tự bấm "Đăng xuất" khi đang xem trang: ẩn nội dung, KHÔNG đẩy sang trang đăng nhập (nơi gọi tự về trang chủ)', async () => {
    const { store, router } = renderAdmin("admin");
    expect(screen.getByText("NỘI DUNG QUẢN TRỊ")).toBeInTheDocument();
    act(() => {
      store.dispatch(setLogoutAction({ manual: true }));
    });
    expect(screen.queryByText("NỘI DUNG QUẢN TRỊ")).not.toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/admin");

    // sau đó khách tự mở một trang cần đăng nhập (kể cả cùng trang, khác tham số) => vẫn được mời đăng nhập như thường
    await act(async () => {
      await router.navigate("/admin?tab=2");
    });
    await waitFor(() => expect(router.state.location.pathname).toBe("/login"));
    expect(router.state.location.search).toBe(`?callback=${encodeURIComponent("/admin?tab=2")}`);
  });
});

describe("Vai trò", () => {
  it("khớp tên role của backend", () => {
    expect(getAppRole({ name: "SUPER_ADMIN" })).toBe("admin");
    expect(getAppRole({ name: "ADMIN" })).toBe("admin");
    expect(getAppRole({ name: "HR" })).toBe("employer");
    expect(getAppRole({ _id: "675f030cb278f288aa3b2cea", name: "Tuyển dụng" })).toBe("employer");
    expect(getAppRole({ name: "NORMAL_USER" })).toBe("candidate");
    expect(getAppRole(null)).toBe("candidate");
    expect(getAppRole({ name: "" })).toBe("candidate");
  });
});

describe("Khôi phục phiên (fetchAccount)", () => {
  it("không có phiên: kết thúc trạng thái loading (lỗi cũ: /admin quay mãi)", async () => {
    vi.mocked(restoreSession).mockResolvedValue(false);
    const store = makeStore();
    expect(store.getState().account.isLoading).toBe(true);

    await store.dispatch(fetchAccount());

    expect(store.getState().account.isLoading).toBe(false);
    expect(store.getState().account.isAuthenticated).toBe(false);
    expect(callFetchAccount).not.toHaveBeenCalled();
  });

  it("token hỏng (401): coi như khách, không kẹt loading", async () => {
    vi.mocked(restoreSession).mockResolvedValue(true);
    vi.mocked(callFetchAccount).mockResolvedValue(fail(401, "Unauthorized") as never);
    const store = makeStore();

    await store.dispatch(fetchAccount());

    expect(store.getState().account.isLoading).toBe(false);
    expect(store.getState().account.isAuthenticated).toBe(false);
  });

  it("có phiên: nạp tài khoản và quyền", async () => {
    vi.mocked(restoreSession).mockResolvedValue(true);
    vi.mocked(callFetchAccount).mockResolvedValue(
      ok({ user: { _id: "u1", name: "Admin", email: "admin@example.com", role: { _id: "r", name: "SUPER_ADMIN" }, permissions: [{ _id: "p1", name: "x", apiPath: "/api/v1/jobs", method: "GET", module: "JOBS" }] } }) as never
    );
    const store = makeStore();

    await store.dispatch(fetchAccount());

    const { account } = store.getState();
    expect(account.isAuthenticated).toBe(true);
    expect(account.isLoading).toBe(false);
    expect(account.user.permissions).toHaveLength(1);
    expect(callFetchAccount).toHaveBeenCalledWith(true);
  });

  it('backend cũ trả "permission" (số ít) khi đăng nhập: vẫn nhận đủ quyền', async () => {
    const { setUserLoginInfo } = await import("@/redux/slice/accountSlide");
    const store = makeStore();
    store.dispatch(setUserLoginInfo({ _id: "u1", name: "HR", role: { _id: "r", name: "HR" }, permission: [{ _id: "p1", name: "x", apiPath: "/api/v1/jobs", method: "GET", module: "JOBS" }] } as never));
    expect(store.getState().account.user.permissions).toHaveLength(1);
  });
});
