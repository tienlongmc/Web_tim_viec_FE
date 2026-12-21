import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DebounceSelect, matchLabel } from "@/components/admin/user/debouce.select";

type Opt = { label: string; value: string };
const ROLES: Opt[] = [
  { label: "HR", value: "1" },
  { label: "NORMAL_USER", value: "2" },
  { label: "SUPER_ADMIN", value: "3" },
];
const serverSearch = (s: string) => ROLES.filter((r) => r.label.toLowerCase().includes(s.toLowerCase()));

/** Tên các mục đang hiện trong danh sách thả xuống */
const shown = () => [...document.querySelectorAll(".ant-select-item-option")].map((o) => o.textContent);

describe("matchLabel", () => {
  it("không phân biệt hoa thường, bỏ dấu tiếng Việt", () => {
    expect(matchLabel("nor", "NORMAL_USER")).toBe(true);
    expect(matchLabel("nha tuyen dung", "Nhà tuyển dụng")).toBe(true);
    expect(matchLabel("Đà", "Da Nang")).toBe(true);
    expect(matchLabel("hr", "SUPER_ADMIN")).toBe(false);
  });
});

describe("DebounceSelect (ô tìm vai trò / công ty)", () => {
  it("gõ chữ là lọc ngay, không phải chờ máy chủ trả lời", async () => {
    const fetchOptions = vi.fn(async (s: string) => serverSearch(s));
    const user = userEvent.setup();
    render(<DebounceSelect showSearch placeholder="Chọn vai trò" fetchOptions={fetchOptions} debounceTimeout={60_000} style={{ width: 200 }} />);

    await user.click(screen.getByRole("combobox"));
    await waitFor(() => expect(shown()).toEqual(["HR", "NORMAL_USER", "SUPER_ADMIN"]));

    await user.type(screen.getByRole("combobox"), "nor");
    expect(shown()).toEqual(["NORMAL_USER"]); // máy chủ chưa được gọi (debounce 60 giây) mà danh sách đã lọc
    expect(fetchOptions).toHaveBeenCalledTimes(1);
  });

  it("kết quả tải ban đầu về muộn không đè lên kết quả tìm", async () => {
    let resolveInitial: (v: Opt[]) => void = () => undefined;
    const fetchOptions = vi.fn((s: string) =>
      s === "" ? new Promise<Opt[]>((r) => (resolveInitial = r)) : Promise.resolve(serverSearch(s))
    );
    const user = userEvent.setup();
    render(<DebounceSelect showSearch placeholder="Chọn vai trò" fetchOptions={fetchOptions} debounceTimeout={0} style={{ width: 200 }} />);

    await user.click(screen.getByRole("combobox")); // bắt đầu tải danh sách ban đầu (chưa về)
    await user.type(screen.getByRole("combobox"), "super");
    await waitFor(() => expect(fetchOptions).toHaveBeenCalledWith("super"));
    await waitFor(() => expect(shown()).toEqual(["SUPER_ADMIN"]));

    resolveInitial(ROLES); // lần tải ban đầu giờ mới về
    await new Promise((r) => setTimeout(r, 20));
    expect(shown()).toEqual(["SUPER_ADMIN"]);
  });
});
