import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/config/api", async (orig) => ({
  ...(await orig<typeof import("@/config/api")>()),
  callFetchJobById: vi.fn(),
  callFetchSimilarJobs: vi.fn(),
  callSearchJobs: vi.fn(),
  callFetchMyResumes: vi.fn(),
  callFetchResumeByUser: vi.fn(),
  callFetchProfile: vi.fn(),
  callFetchUserById: vi.fn(),
  callCreateResume: vi.fn(),
  callUploadSingleFile: vi.fn(),
}));

import {
  callCreateResume,
  callFetchJobById,
  callFetchMyResumes,
  callFetchProfile,
  callFetchResumeByUser,
  callFetchSimilarJobs,
  callFetchUserById,
  callSearchJobs,
} from "@/config/api";
import { setCaps } from "@/config/backend";
import ClientJobDetailPage from "../job/detail";
import { accountState, fail, makeJob, ok, page, renderPage } from "@/test/utils";

const JOB = makeJob(1, {
  name: "Kế toán tổng hợp",
  requirements: "<ul><li>Thành thạo Excel</li></ul>",
  benefits: "<p>Lương tháng 13</p>",
  salaryMin: 12_000_000,
  salaryMax: 18_000_000,
  experience: 2,
  category: "Kế toán",
  workType: "FULL_TIME",
});
const ROUTE = `/viec-lam/ke-toan-tong-hop-${JOB._id}`;

const fetchJob = vi.mocked(callFetchJobById);
const createResume = vi.mocked(callCreateResume);

const renderDetail = (role: Parameters<typeof accountState>[0] = "candidate") =>
  renderPage(<ClientJobDetailPage />, { path: "/viec-lam/:slug", route: ROUTE, account: accountState(role) });

beforeEach(() => {
  setCaps({ v2: true });
  fetchJob.mockResolvedValue(ok(JOB) as never);
  vi.mocked(callFetchSimilarJobs).mockResolvedValue(ok([makeJob(2, { name: "Kế toán thuế" })]) as never);
  vi.mocked(callSearchJobs).mockResolvedValue(page([]) as never);
  vi.mocked(callFetchMyResumes).mockResolvedValue(page([]) as never);
  vi.mocked(callFetchResumeByUser).mockResolvedValue(ok([{ _id: "r0", url: "cv-da-nop.pdf", status: "PENDING", jobId: { _id: "khac", name: "Việc khác" } }], 201) as never);
  vi.mocked(callFetchProfile).mockResolvedValue(ok({ _id: "64b0000000000000000000aa", name: "Nguyễn Văn A", cvs: [{ name: "CV chính 2026", url: "cv-chinh.pdf" }] }) as never);
  vi.mocked(callFetchUserById).mockResolvedValue(ok({ _id: "64b0000000000000000000aa", name: "Nguyễn Văn A" }) as never);
});

describe("Chi tiết việc làm", () => {
  it("hiện đủ thông tin: lương, yêu cầu, quyền lợi, công ty, việc tương tự", async () => {
    renderDetail("guest");

    expect(await screen.findByRole("heading", { level: 1, name: "Kế toán tổng hợp" })).toBeInTheDocument();
    expect(screen.getByText("12 - 18 triệu")).toBeInTheDocument();
    expect(screen.getByText("2 năm")).toBeInTheDocument();
    expect(screen.getByText("Kế toán")).toBeInTheDocument();
    expect(screen.getByText("Thành thạo Excel")).toBeInTheDocument();
    expect(screen.getByText("Lương tháng 13")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Xem trang công ty/ })).toHaveAttribute("href", "/cong-ty/cong-ty-abc-64b0000000000000000000c1");
    expect(await screen.findByText("Kế toán thuế")).toBeInTheDocument();
  });

  it("làm sạch HTML từ server: không chạy script, không giữ thuộc tính sự kiện", async () => {
    fetchJob.mockResolvedValue(
      ok({ ...JOB, description: '<p>Mô tả an toàn</p><img src="x" onerror="window.__xss=1"><script>window.__xss=2</script><a href="javascript:alert(1)">bấm</a>' }) as never
    );
    const { container } = renderDetail("guest");

    expect(await screen.findByText("Mô tả an toàn")).toBeInTheDocument();
    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelector("[onerror]")).toBeNull();
    expect(container.innerHTML).not.toContain("javascript:");
    expect((window as unknown as { __xss?: number }).__xss).toBeUndefined();
  });

  it("tin hết hạn: báo rõ và khóa nút ứng tuyển", async () => {
    fetchJob.mockResolvedValue(ok({ ...JOB, endDate: "2020-01-01T00:00:00.000Z" }) as never);
    renderDetail();

    expect(await screen.findByText(/đã hết hạn hoặc tạm dừng/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Đã hết hạn nộp" })).toBeDisabled();
  });

  it("không tìm thấy tin (backend cũ trả chuỗi, backend mới trả 404): hiện trang báo lỗi thân thiện", async () => {
    fetchJob.mockResolvedValue(ok("not found job") as never);
    renderDetail("guest");
    expect(await screen.findByText(/không tồn tại hoặc đã bị gỡ/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Xem việc làm khác" })).toHaveAttribute("href", "/viec-lam");
  });
});

describe("Ứng tuyển", () => {
  it("chọn CV đã có trong hồ sơ rồi nộp: gọi API đúng dữ liệu, nút đổi thành Đã ứng tuyển", async () => {
    createResume.mockResolvedValue(ok({ _id: "r1" }, 201) as never);
    renderDetail();
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Ứng tuyển ngay" }));
    const dialog = await screen.findByRole("dialog");
    // CV trong hồ sơ được chọn sẵn; CV từng nộp cũng có trong danh sách
    expect(await within(dialog).findByRole("radio", { name: "CV chính 2026" })).toBeChecked();
    expect(within(dialog).getByRole("radio", { name: 'CV đã gửi khi ứng tuyển "Việc khác"' })).toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Nộp hồ sơ" }));

    await waitFor(() => expect(createResume).toHaveBeenCalledWith("cv-chinh.pdf", "64b0000000000000000000c1", JOB._id));
    expect(await screen.findByRole("button", { name: /Đã ứng tuyển/ })).toBeDisabled();
  });

  it("nộp trùng (409): báo đã ứng tuyển, không đóng hộp thoại", async () => {
    createResume.mockResolvedValue(fail(409, "Bạn đã ứng tuyển công việc này rồi") as never);
    renderDetail();
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Ứng tuyển ngay" }));
    const dialog = await screen.findByRole("dialog");
    await within(dialog).findByRole("radio", { name: "CV chính 2026" });
    await user.click(within(dialog).getByRole("button", { name: "Nộp hồ sơ" }));

    expect(await within(dialog).findByRole("alert")).toHaveTextContent("Bạn đã ứng tuyển việc làm này rồi.");
  });

  it("chưa chọn CV (chọn tải mới nhưng chưa tải): nhắc người dùng, không gọi API", async () => {
    vi.mocked(callFetchProfile).mockResolvedValue(ok({ _id: "64b0000000000000000000aa", name: "A", cvs: [] }) as never);
    vi.mocked(callFetchResumeByUser).mockResolvedValue(ok([], 201) as never);
    renderDetail();
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Ứng tuyển ngay" }));
    const dialog = await screen.findByRole("dialog");
    expect(await within(dialog).findByRole("radio", { name: "Tải CV mới từ máy" })).toBeChecked();
    await user.click(within(dialog).getByRole("button", { name: "Nộp hồ sơ" }));

    expect(await within(dialog).findByRole("alert")).toHaveTextContent("Vui lòng chọn hoặc tải lên CV");
    expect(createResume).not.toHaveBeenCalled();
  });

  it("đã ứng tuyển từ trước: nút bị khóa ngay khi mở trang", async () => {
    vi.mocked(callFetchMyResumes).mockResolvedValue(page([{ _id: "r9", url: "x.pdf", status: "PENDING", jobId: { _id: JOB._id, name: JOB.name } }]) as never);
    renderDetail();
    expect(await screen.findByRole("button", { name: /Đã ứng tuyển/ })).toBeDisabled();
  });

  it("khách bấm ứng tuyển: mời đăng nhập và quay lại đúng tin này", async () => {
    renderDetail("guest");
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Ứng tuyển ngay" }));
    await user.click(await screen.findByRole("button", { name: "Đăng nhập để ứng tuyển" }));

    await waitFor(() => expect(screen.getByTestId("location")).toHaveTextContent(`/login?callback=${encodeURIComponent(ROUTE)}`));
    expect(createResume).not.toHaveBeenCalled();
  });

  it("backend cũ: kiểm tra đã ứng tuyển bằng danh sách hồ sơ cũ (POST /resumes/by-user)", async () => {
    setCaps({ v2: false });
    vi.mocked(callFetchResumeByUser).mockResolvedValue(ok([{ _id: "r9", url: "x.pdf", status: "PENDING", jobId: { _id: JOB._id, name: JOB.name } }], 201) as never);
    renderDetail();
    expect(await screen.findByRole("button", { name: /Đã ứng tuyển/ })).toBeDisabled();
    expect(callFetchMyResumes).not.toHaveBeenCalled();
  });
});
