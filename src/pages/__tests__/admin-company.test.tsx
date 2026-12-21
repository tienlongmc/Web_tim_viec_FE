import { describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import { accountState, page, renderPage } from "@/test/utils";
import { canManageCompany } from "@/config/roles";
import { ALL_PERMISSIONS } from "@/config/permissions";
import CompanyPage from "@/pages/admin/company";

vi.mock("@/config/api", async (orig) => ({
  ...(await orig<typeof import("@/config/api")>()),
  callFetchCompany: vi.fn(),
  callDeleteCompany: vi.fn(),
}));

import { callFetchCompany } from "@/config/api";

const OWN = "64b0000000000000000000c1"; // công ty của tài khoản nhà tuyển dụng trong accountState("employer")
const OTHER = "64b0000000000000000000c2";
const companies = [
  { _id: OWN, name: "Công ty ABC", address: "Hà Nội", createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-02T00:00:00Z" },
  { _id: OTHER, name: "Công ty XYZ", address: "Đà Nẵng", createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-02T00:00:00Z" },
];

const withPermissions = (role: "employer" | "admin") => {
  const acc = accountState(role);
  const c = ALL_PERMISSIONS.COMPANIES;
  acc.user.permissions = (role === "admin" ? [c.GET_PAGINATE, c.CREATE, c.UPDATE, c.DELETE] : [c.GET_PAGINATE, c.UPDATE]).map((p, i) => ({
    _id: String(i),
    name: p.apiPath,
    ...p,
  }));
  return acc;
};

const rowOf = (name: string) => screen.getByText(name).closest("tr") as HTMLElement;

describe("canManageCompany", () => {
  it("quản trị: mọi công ty; nhà tuyển dụng: chỉ công ty của mình; ứng viên: không", () => {
    expect(canManageCompany({ role: { name: "SUPER_ADMIN" } }, OTHER)).toBe(true);
    expect(canManageCompany({ role: { name: "HR" }, company: { _id: OWN } }, OWN)).toBe(true);
    expect(canManageCompany({ role: { name: "HR" }, company: { _id: OWN } }, OTHER)).toBe(false);
    expect(canManageCompany({ role: { name: "HR" }, company: { _id: "" } }, "")).toBe(false);
    expect(canManageCompany({ role: { name: "NORMAL_USER" } }, OWN)).toBe(false);
  });
});

describe("Trang quản trị: danh sách công ty", () => {
  it("nhà tuyển dụng chỉ thấy STT + Tên, nút Sửa chỉ ở công ty của mình", async () => {
    vi.mocked(callFetchCompany).mockResolvedValue(page(companies, 2, 1, 10) as never);
    renderPage(<CompanyPage />, { account: withPermissions("employer") });

    await waitFor(() => expect(screen.getByText("Công ty XYZ")).toBeInTheDocument());
    expect(screen.queryByText(OTHER)).toBeNull(); // không lộ mã công ty khác
    expect(screen.queryByText("Đà Nẵng")).toBeNull();
    expect(screen.queryByRole("columnheader", { name: /Mã|Địa chỉ|Ngày tạo|Ngày cập nhật/ })).toBeNull();
    expect(screen.queryByLabelText(/Địa chỉ/)).toBeNull(); // ô lọc địa chỉ

    expect(within(rowOf("Công ty ABC")).queryByLabelText("edit")).not.toBeNull();
    expect(within(rowOf("Công ty XYZ")).queryByLabelText("edit")).toBeNull();
    expect(screen.queryByLabelText("delete")).toBeNull();
    expect(screen.queryByRole("button", { name: /Thêm mới/ })).toBeNull();
  });

  it("quản trị giữ bảng đầy đủ, sửa / xoá được mọi công ty", async () => {
    vi.mocked(callFetchCompany).mockResolvedValue(page(companies, 2, 1, 10) as never);
    renderPage(<CompanyPage />, { account: withPermissions("admin") });

    await waitFor(() => expect(screen.getByText("Công ty XYZ")).toBeInTheDocument());
    expect(screen.getByText(OTHER)).toBeInTheDocument();
    expect(screen.getAllByText("Đà Nẵng").length).toBeGreaterThan(0);
    expect(within(rowOf("Công ty XYZ")).queryByLabelText("edit")).not.toBeNull();
    expect(within(rowOf("Công ty XYZ")).queryByLabelText("delete")).not.toBeNull();
  });
});
