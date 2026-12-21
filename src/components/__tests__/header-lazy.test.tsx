import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Header from "../client/header.client";
import { accountState, renderPage } from "@/test/utils";

// Menu tài khoản (Dropdown) và menu trượt (Drawer) được tải lười để gói đầu nhẹ hơn:
// kiểm tra người dùng vẫn mở được cả hai như trước.
describe("Header: menu tải lười", () => {
  it("đã đăng nhập: bấm nút tài khoản mở menu có Đăng xuất", async () => {
    renderPage(<Header />, { account: accountState("candidate") });
    await screen.findByText("Nguyễn Văn A");
    // Dropdown tải xong mới gắn menu vào nút (trước đó nút vẫn hiện): bấm lại tới khi menu mở
    let item: HTMLElement | null = null;
    for (let i = 0; i < 40 && !item; i++) {
      fireEvent.click(screen.getByRole("button", { name: "Tài khoản" }));
      item = await screen.findByText("Đăng xuất", {}, { timeout: 300 }).catch(() => null);
    }
    expect(item).toBeInTheDocument();
  });

  it("bấm nút menu mở menu trượt với các liên kết", async () => {
    renderPage(<Header />);
    expect(screen.queryByRole("link", { name: "Trang chủ" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Mở menu" }));
    expect(await screen.findByRole("link", { name: "Trang chủ" }, { timeout: 10000 })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Đăng nhập" }).length).toBeGreaterThan(0);
  });
});
