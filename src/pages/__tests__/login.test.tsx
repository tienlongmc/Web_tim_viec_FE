import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/config/api", async (orig) => ({
  ...(await orig<typeof import("@/config/api")>()),
  callLogin: vi.fn(),
  callGoogleLogin: vi.fn(),
}));
vi.mock("@/config/session", () => ({ establishSession: vi.fn().mockResolvedValue("cookie"), restoreSession: vi.fn().mockResolvedValue(false) }));

import { callGoogleLogin, callLogin } from "@/config/api";
import { setCaps } from "@/config/backend";
import { establishSession } from "@/config/session";
import LoginPage from "../auth/login";
import { fail, ok, renderPage } from "@/test/utils";

const login = vi.mocked(callLogin);

const USER = { _id: "u1", email: "a@example.com", name: "Nguyễn Văn A", role: { _id: "r1", name: "NORMAL_USER" }, permissions: [] };

const fillAndSubmit = async (email: string, password: string) => {
  const user = userEvent.setup();
  if (email) await user.type(screen.getByLabelText("Email"), email);
  if (password) await user.type(screen.getByLabelText("Mật khẩu"), password);
  await user.click(screen.getByRole("button", { name: "Đăng nhập" }));
};

beforeEach(() => setCaps({ v2: true }));

describe("Trang đăng nhập", () => {
  it("đăng nhập đúng: lưu phiên, cập nhật tài khoản, quay lại trang đang xem", async () => {
    login.mockResolvedValue(ok({ access_token: "TOKEN", user: USER }, 201) as never);
    const { store } = renderPage(<LoginPage />, { path: "/login", route: `/login?callback=${encodeURIComponent("/viec-lam?q=react")}` });

    await fillAndSubmit("  a@example.com ", "123456");

    await waitFor(() => expect(screen.getByTestId("location")).toHaveTextContent("/viec-lam?q=react"));
    expect(login).toHaveBeenCalledWith("a@example.com", "123456");
    expect(establishSession).toHaveBeenCalledWith("TOKEN");
    expect(store.getState().account.isAuthenticated).toBe(true);
    expect(store.getState().account.user.name).toBe("Nguyễn Văn A");
  });

  it("callback trỏ ra trang ngoài bị bỏ qua (chặn open redirect)", async () => {
    login.mockResolvedValue(ok({ access_token: "TOKEN", user: USER }, 201) as never);
    renderPage(<LoginPage />, { path: "/login", route: `/login?callback=${encodeURIComponent("https://evil.example/steal")}` });

    await fillAndSubmit("a@example.com", "123456");

    await waitFor(() => expect(screen.getByTestId("location")).toHaveTextContent(/^\/$/));
  });

  it("sai mật khẩu: báo lỗi tiếng Việt, không đăng nhập", async () => {
    login.mockResolvedValue(fail(401, "Unauthorized") as never);
    const { store } = renderPage(<LoginPage />, { path: "/login", route: "/login" });

    await fillAndSubmit("a@example.com", "sai-mat-khau");

    expect(await screen.findByRole("alert")).toHaveTextContent("Email hoặc mật khẩu không đúng.");
    expect(store.getState().account.isAuthenticated).toBe(false);
    expect(establishSession).not.toHaveBeenCalled();
    expect(screen.getByTestId("location")).toHaveTextContent("/login");
  });

  it("kiểm tra dữ liệu nhập trước khi gọi API", async () => {
    renderPage(<LoginPage />, { path: "/login", route: "/login" });

    await fillAndSubmit("khong-phai-email", "");

    expect(await screen.findByText("Email không hợp lệ")).toBeInTheDocument();
    expect(await screen.findByText("Vui lòng nhập mật khẩu")).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });

  it("đã đăng nhập sẵn thì chuyển đi ngay", async () => {
    const { accountState } = await import("@/test/utils");
    renderPage(<LoginPage />, { path: "/login", route: "/login?callback=%2Fho-so", account: accountState("candidate") });
    await waitFor(() => expect(screen.getByTestId("location")).toHaveTextContent("/ho-so"));
  });

  it("đăng nhập Google mang theo đường dẫn nội bộ để quay lại", async () => {
    renderPage(<LoginPage />, { path: "/login", route: "/login?callback=%2Fviec-da-luu" });
    await userEvent.setup().click(screen.getByRole("button", { name: /Google/ }));
    expect(callGoogleLogin).toHaveBeenCalledWith("/viec-da-luu");
  });

  it("backend cũ chưa có quên mật khẩu thì ẩn liên kết", () => {
    setCaps({ v2: false });
    renderPage(<LoginPage />, { path: "/login", route: "/login" });
    expect(screen.queryByText("Quên mật khẩu?")).not.toBeInTheDocument();
  });
});
