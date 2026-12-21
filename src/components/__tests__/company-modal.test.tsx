import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App as AntApp } from "antd";
import ModalCompany from "@/components/admin/company/modal.company";
import type { ICompany } from "@/types/backend";

vi.mock("react-quill", () => ({
  default: ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
    <textarea aria-label="Giới thiệu" value={value} onChange={(e) => onChange(e.target.value)} />
  ),
}));
vi.mock("@/config/api", () => ({
  callCreateCompany: vi.fn(),
  callUpdateCompany: vi.fn(),
  callUploadSingleFile: vi.fn(),
}));

import { callUpdateCompany } from "@/config/api";

const COMPANY: ICompany = { _id: "64b0000000000000000000c1", name: "Công ty ABC", address: "Hà Nội", logo: "abc.png", description: "" };

const renderModal = (data: ICompany) =>
  render(
    <AntApp>
      <ModalCompany openModal setOpenModal={() => undefined} dataInit={data} setDataInit={() => undefined} reloadTable={() => undefined} />
    </AntApp>
  );

describe("ModalCompany: giới thiệu công ty là bắt buộc (backend cũng bắt buộc)", () => {
  it("để trống giới thiệu: báo ngay, không gọi API", async () => {
    const user = userEvent.setup();
    renderModal(COMPANY);
    await user.click(await screen.findByRole("button", { name: /Cập nhật/ }));
    expect(await screen.findByText("Vui lòng nhập giới thiệu công ty")).toBeInTheDocument();
    expect(callUpdateCompany).not.toHaveBeenCalled();
  });

  it("có giới thiệu: gọi API cập nhật", async () => {
    vi.mocked(callUpdateCompany).mockResolvedValue({ statusCode: 200, message: "ok", data: {} } as never);
    const user = userEvent.setup();
    renderModal({ ...COMPANY, description: "<p>Công ty phần mềm</p>" });
    await user.click(await screen.findByRole("button", { name: /Cập nhật/ }));
    await waitFor(() => expect(callUpdateCompany).toHaveBeenCalledWith(COMPANY._id, "Công ty ABC", "Hà Nội", "<p>Công ty phần mềm</p>", "abc.png"));
  });
});
