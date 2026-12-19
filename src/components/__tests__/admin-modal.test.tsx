import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { renderHook, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App as AntApp } from "antd";
import { useOpenSession } from "@/hooks/use-open-session";
import ModalPermission from "@/components/admin/permission/modal.permission";
import type { IPermission } from "@/types/backend";

vi.mock("@/config/api", () => ({
  callCreatePermission: vi.fn(),
  callUpdatePermission: vi.fn(),
}));

const PERMISSION: IPermission = { _id: "64b000000000000000000001", name: "Update jobs", apiPath: "/api/v1/jobs/:id", method: "PATCH", module: "JOBS" };

/** Trang quản trị thu nhỏ: 2 nút mở modal ở chế độ sửa / thêm mới như trang thật */
const Harness = () => {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<IPermission | null>(null);
  return (
    <AntApp>
      <button
        onClick={() => {
          setData(PERMISSION);
          setOpen(true);
        }}
      >
        mở sửa
      </button>
      <button
        onClick={() => {
          setData(null);
          setOpen(true);
        }}
      >
        mở thêm
      </button>
      <ModalPermission openModal={open} setOpenModal={setOpen} dataInit={data} setDataInit={setData} reloadTable={() => undefined} />
    </AntApp>
  );
};

describe("useOpenSession", () => {
  it("tăng 1 mỗi lần mở, giữ nguyên khi đóng hoặc render lại", () => {
    const { result, rerender } = renderHook(({ open }) => useOpenSession(open), { initialProps: { open: false } });
    expect(result.current).toBe(0);
    rerender({ open: true });
    expect(result.current).toBe(1);
    rerender({ open: true });
    expect(result.current).toBe(1);
    rerender({ open: false });
    expect(result.current).toBe(1);
    rerender({ open: true });
    expect(result.current).toBe(2);
  });
});

describe("modal quản trị", () => {
  it("sửa một mục rồi bấm thêm mới: form phải trống, không dính dữ liệu của mục vừa sửa", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByText("mở sửa"));
    expect(await screen.findByText("Cập nhật quyền hạn")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Nhập tên quyền hạn")).toHaveValue("Update jobs");
    expect(screen.getByPlaceholderText("Ví dụ: /api/v1/jobs/:id")).toHaveValue("/api/v1/jobs/:id");

    await user.click(screen.getByRole("button", { name: "Hủy" }));
    await waitFor(() => expect(screen.queryByText("Cập nhật quyền hạn")).not.toBeInTheDocument());

    await user.click(screen.getByText("mở thêm"));
    expect(await screen.findByText("Thêm quyền hạn")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Nhập tên quyền hạn")).toHaveValue("");
    expect(screen.getByPlaceholderText("Ví dụ: /api/v1/jobs/:id")).toHaveValue("");

    // mở lại chế độ sửa: lại thấy đúng dữ liệu của mục đó
    await user.click(screen.getByRole("button", { name: "Hủy" }));
    await waitFor(() => expect(screen.queryByText("Thêm quyền hạn")).not.toBeInTheDocument());
    await user.click(screen.getByText("mở sửa"));
    expect(await screen.findByText("Cập nhật quyền hạn")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Nhập tên quyền hạn")).toHaveValue("Update jobs");
  });
});
