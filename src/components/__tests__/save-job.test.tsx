import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/config/api", async (orig) => ({
  ...(await orig<typeof import("@/config/api")>()),
  callSaveJob: vi.fn(),
  callUnsaveJob: vi.fn(),
  callFetchSavedJobIds: vi.fn(),
  callFetchSavedJobs: vi.fn(),
}));

import { callFetchSavedJobIds, callSaveJob, callUnsaveJob } from "@/config/api";
import { setCaps } from "@/config/backend";
import { fetchSavedJobIds, readLocalSaved } from "@/config/saved-jobs";
import JobItem from "../job/job-item";
import { accountState, fail, makeJob, ok, renderPage } from "@/test/utils";

const JOB = makeJob(5, { name: "Nhân viên kinh doanh" });
const USER_ID = accountState("candidate").user._id;
const save = vi.mocked(callSaveJob);
const unsave = vi.mocked(callUnsaveJob);

beforeEach(() => setCaps({ v2: true }));

describe("Lưu việc làm", () => {
  it("đã đăng nhập: bấm lưu gọi API, nút chuyển trạng thái; bấm lần nữa để bỏ lưu", async () => {
    save.mockResolvedValue(ok({ jobId: JOB._id, saved: true }, 201) as never);
    unsave.mockResolvedValue(ok({ jobId: JOB._id, saved: false }) as never);
    const { store } = renderPage(<JobItem job={JOB as never} />, { account: accountState("candidate") });
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Lưu tin" }));
    await waitFor(() => expect(save).toHaveBeenCalledWith(JOB._id));
    const savedButton = await screen.findByRole("button", { name: "Bỏ lưu" });
    expect(savedButton).toHaveAttribute("aria-pressed", "true");
    expect(store.getState().savedJobs.ids).toContain(JOB._id);

    await user.click(savedButton);
    await waitFor(() => expect(unsave).toHaveBeenCalledWith(JOB._id));
    expect(await screen.findByRole("button", { name: "Lưu tin" })).toHaveAttribute("aria-pressed", "false");
    expect(store.getState().savedJobs.ids).not.toContain(JOB._id);
  });

  it("việc đã lưu từ trước hiện sẵn trạng thái đã lưu", () => {
    renderPage(<JobItem job={JOB as never} />, { account: accountState("candidate"), savedIds: [JOB._id] });
    expect(screen.getByRole("button", { name: "Bỏ lưu" })).toHaveAttribute("aria-pressed", "true");
  });

  it("API lỗi: giữ nguyên trạng thái", async () => {
    save.mockResolvedValue(fail(500, "Internal server error") as never);
    const { store } = renderPage(<JobItem job={JOB as never} />, { account: accountState("candidate") });

    await userEvent.setup().click(screen.getByRole("button", { name: "Lưu tin" }));

    await waitFor(() => expect(save).toHaveBeenCalled());
    expect(screen.getByRole("button", { name: "Lưu tin" })).toHaveAttribute("aria-pressed", "false");
    expect(store.getState().savedJobs.ids).toHaveLength(0);
  });

  it("khách bấm lưu: chuyển tới trang đăng nhập, không gọi API", async () => {
    renderPage(<JobItem job={JOB as never} />, { route: "/viec-lam?q=sale", path: "/viec-lam" });

    await userEvent.setup().click(screen.getByRole("button", { name: "Lưu tin" }));

    await waitFor(() => expect(screen.getByTestId("location")).toHaveTextContent(`/login?callback=${encodeURIComponent("/viec-lam?q=sale")}`));
    expect(save).not.toHaveBeenCalled();
  });

  it("backend cũ (chưa có API lưu việc): lưu trên trình duyệt theo từng tài khoản", async () => {
    setCaps({ v2: false });
    const { store } = renderPage(<JobItem job={JOB as never} />, { account: accountState("candidate") });

    await userEvent.setup().click(screen.getByRole("button", { name: "Lưu tin" }));

    expect(await screen.findByRole("button", { name: "Bỏ lưu" })).toBeInTheDocument();
    expect(save).not.toHaveBeenCalled();
    expect(readLocalSaved(USER_ID)).toEqual([JOB._id]);
    expect(readLocalSaved("tai-khoan-khac")).toEqual([]);
    expect(store.getState().savedJobs.ids).toEqual([JOB._id]);
  });

  it("khi backend được nâng cấp: việc lưu trên trình duyệt tự chuyển lên máy chủ", async () => {
    window.localStorage.setItem(`saved_job_ids:${USER_ID}`, JSON.stringify(["j1", "j2"]));
    save.mockResolvedValue(ok({ saved: true }, 201) as never);
    vi.mocked(callFetchSavedJobIds).mockResolvedValue(ok(["j1", "j2", "j3"]) as never);

    const ids = await fetchSavedJobIds(USER_ID);

    expect(save).toHaveBeenCalledTimes(2);
    expect(ids).toEqual(["j1", "j2", "j3"]);
    expect(readLocalSaved(USER_ID)).toEqual([]);
  });
});
