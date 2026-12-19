import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/config/api", async (orig) => ({
  ...(await orig<typeof import("@/config/api")>()),
  callSearchJobs: vi.fn(),
  callSuggestJobs: vi.fn(),
}));

import { callSearchJobs } from "@/config/api";
import { setCaps } from "@/config/backend";
import { queryClient } from "@/config/query-client";
import JobSearchPage from "../job";
import { fail, makeJob, page, renderPage } from "@/test/utils";

const search = vi.mocked(callSearchJobs);
const lastQuery = () => search.mock.calls[search.mock.calls.length - 1][0];
const location = () => screen.getByTestId("location").textContent ?? "";

beforeEach(() => {
  queryClient.clear();
  setCaps({ v2: true });
});

const renderSearch = (route = "/viec-lam") => renderPage(<JobSearchPage />, { path: "/viec-lam", route });

describe("Trang tìm việc", () => {
  it("hiện danh sách việc và tổng số kết quả theo từ khóa trên URL", async () => {
    search.mockResolvedValue(page([makeJob(1, { name: "Lập trình viên React" }), makeJob(2, { name: "Kỹ sư Node.js" })], 2) as never);
    renderSearch("/viec-lam?q=react");

    expect(await screen.findByText("Lập trình viên React")).toBeInTheDocument();
    expect(screen.getByText("Kỹ sư Node.js")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent('Việc làm "react"');
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("2 kết quả");
    expect(lastQuery()).toContain("q=react");
    expect(lastQuery()).toContain("current=1");
    // thẻ việc dẫn tới URL đẹp có slug + id
    expect(screen.getByRole("link", { name: "Lập trình viên React" })).toHaveAttribute("href", "/viec-lam/lap-trinh-vien-react-64b000000000000000000001");
  });

  it("chọn bộ lọc: cập nhật URL, quay về trang 1 và gọi lại API với tham số mới", async () => {
    search.mockResolvedValue(page([makeJob(1)], 40, 3) as never);
    renderSearch("/viec-lam?q=react&page=3");
    await screen.findByText("Việc làm số 1");
    const user = userEvent.setup();

    await user.click(screen.getByRole("checkbox", { name: "Chuyên gia / Senior" }));
    await waitFor(() => expect(location()).toContain("level=SENIOR"));
    expect(location()).not.toContain("page=3");
    await waitFor(() => expect(lastQuery()).toContain("level=SENIOR"));
    expect(lastQuery()).toContain("current=1");

    await user.click(screen.getByRole("radio", { name: "15 - 20 triệu" }));
    await waitFor(() => expect(lastQuery()).toContain("salary>=15000000"));
    expect(lastQuery()).toContain("salary<=20000000");
    expect(location()).toContain("salary=15-20");
    // bộ lọc đang bật hiện thành thẻ, xóa hết thì URL chỉ còn từ khóa
    await user.click(screen.getByRole("button", { name: "Xóa tất cả" }));
    await waitFor(() => expect(location()).toBe("/viec-lam?q=react"));
  });

  it("đọc đủ bộ lọc từ URL (chia sẻ link giữ nguyên kết quả)", async () => {
    search.mockResolvedValue(page([makeJob(1)]) as never);
    renderSearch(`/viec-lam?loc=HANOI&cat=${encodeURIComponent("IT phần mềm")}&type=REMOTE&exp=1-3&sort=-salary`);
    await screen.findByText("Việc làm số 1");

    const q = lastQuery();
    expect(q).toContain("location=HANOI");
    expect(q).toContain(`category=${encodeURIComponent("IT phần mềm")}`);
    expect(q).toContain("workType=REMOTE");
    expect(q).toContain("experience>=1");
    expect(q).toContain("sort=-salary");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Việc làm tại Hà Nội");
    expect(screen.getByRole("checkbox", { name: "Làm từ xa" })).toBeChecked();
  });

  it("phân trang: sang trang 2 gọi API với current=2 và ghi vào URL", async () => {
    search.mockResolvedValue(page([makeJob(1)], 30) as never);
    renderSearch();
    await screen.findByText("Việc làm số 1");

    await userEvent.setup().click(screen.getByTitle("2"));

    await waitFor(() => expect(lastQuery()).toContain("current=2"));
    expect(location()).toContain("page=2");
  });

  it("không có kết quả: hiện trạng thái rỗng", async () => {
    search.mockResolvedValue(page([]) as never);
    renderSearch("/viec-lam?q=khongco");
    expect(await screen.findByText(/Không tìm thấy việc làm phù hợp/)).toBeInTheDocument();
  });

  it("API lỗi: hiện thông báo và nút thử lại", async () => {
    search.mockResolvedValueOnce(fail(500, "Internal server error") as never);
    renderSearch();
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Có lỗi xảy ra");

    search.mockResolvedValue(page([makeJob(7)]) as never);
    await userEvent.setup().click(within(alert).getByRole("button", { name: "Thử lại" }));
    expect(await screen.findByText("Việc làm số 7")).toBeInTheDocument();
  });

  it("backend cũ: ẩn bộ lọc chưa hỗ trợ, tìm theo tên và chỉ lấy tin còn hạn", async () => {
    setCaps({ v2: false });
    search.mockResolvedValue(page([makeJob(1)]) as never);
    renderSearch(`/viec-lam?q=react&cat=${encodeURIComponent("IT phần mềm")}`);
    await screen.findByText("Việc làm số 1");

    expect(screen.queryByText("Ngành nghề")).not.toBeInTheDocument();
    expect(screen.queryByText("Kinh nghiệm")).not.toBeInTheDocument();
    expect(screen.queryByText("Hình thức làm việc")).not.toBeInTheDocument();
    expect(screen.getByText("Cấp bậc")).toBeInTheDocument();
    const q = lastQuery();
    expect(q).toContain("name=/react/i");
    expect(q).toContain("isActive=true");
    expect(q).not.toContain("category=");
    expect(q).not.toMatch(/(^|&)q=/);
  });
});
